import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Check,
  Download,
  Image as ImageIcon,
  Layers,
  Move,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import api, { formatCurrency, resolveMediaUrl } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const DEFAULT_SLOT_TRANSFORMS = {
  top: { x: 0.5, y: 0.43, scale: 0.54, rotation: 0, opacity: 0.96 },
  outerwear: { x: 0.5, y: 0.43, scale: 0.56, rotation: 0, opacity: 0.96 },
  bottom: { x: 0.5, y: 0.72, scale: 0.56, rotation: 0, opacity: 0.95 },
  full: { x: 0.5, y: 0.54, scale: 0.65, rotation: 0, opacity: 0.96 },
  accessory_bag: { x: 0.72, y: 0.54, scale: 0.25, rotation: 0, opacity: 0.98 },
  accessory_jewelry: { x: 0.5, y: 0.25, scale: 0.16, rotation: 0, opacity: 0.98 },
};

const STUDIO_BACKDROPS = [
  {
    label: "Parisian Atelier Look",
    url: "/media/images/ac30d75310b6cd28927b140dc882b00e.jpg",
  },
  {
    label: "Editorial Mirror Studio",
    url: "/media/images/deb47181913e86c7789abff33d849b5e.jpg",
  },
  {
    label: "Casual Studio Portrait",
    url: "/media/images/9e990f6d93d03bb6e1c729bfc079e71a.jpg",
  },
];

export default function VirtualTryOnPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addItem, addOutfit, showToast } = useCart();

  const initialProductId = searchParams.get("product");
  const initialOutfitId = searchParams.get("outfit");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const loadedImagesRef = useRef(new Map());
  const poseLandmarkerRef = useRef(null);
  const poseLoopRef = useRef(null);
  const dragStateRef = useRef(null);

  const [products, setProducts] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [catalogTab, setCatalogTab] = useState("all"); // all | top | bottom | accessory | outfits

  // Active overlay layers: [{ product, roleLabel, x, y, scale, rotation, opacity }]
  const [layers, setLayers] = useState([]);
  const [activeLayerIdx, setActiveLayerIdx] = useState(0);
  const [activeOutfitMeta, setActiveOutfitMeta] = useState(null);

  // Camera & Fallback Backdrop State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [backdropUrl, setBackdropUrl] = useState("");
  const [mirrorCamera, setMirrorCamera] = useState(true);

  // Pose Detection State (optional MediaPipe enhancement)
  const [poseEnabled, setPoseEnabled] = useState(false);
  const [poseStatus, setPoseStatus] = useState("idle"); // idle | loading | active | unavailable
  const [latestPose, setLatestPose] = useState(null);

  // Captured snapshot modal
  const [capturedDataUrl, setCapturedDataUrl] = useState("");

  // Load products & outfits
  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/api/products", { params: { tryon_only: true } }),
      api.get("/api/outfits"),
    ])
      .then(([prodRes, outfitRes]) => {
        if (!active) return;
        const prods = prodRes.data;
        const outs = outfitRes.data;
        setProducts(prods);
        setOutfits(outs);

        if (initialOutfitId) {
          const foundOutfit = outs.find(
            (o) => String(o.id) === String(initialOutfitId) || o.slug === initialOutfitId
          );
          if (foundOutfit) {
            loadOutfitLayers(foundOutfit);
            return;
          }
        }

        if (initialProductId) {
          const foundProd = prods.find(
            (p) => String(p.id) === String(initialProductId) || p.slug === initialProductId
          );
          if (foundProd) {
            selectSingleProduct(foundProd);
            return;
          }
        }

        if (prods.length > 0) {
          selectSingleProduct(prods[0]);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [initialProductId, initialOutfitId]);

  const makeLayerFromProduct = (product, roleLabel = null) => {
    const preset =
      DEFAULT_SLOT_TRANSFORMS[product.tryon_slot] || DEFAULT_SLOT_TRANSFORMS.top;
    return {
      product,
      roleLabel: roleLabel || product.tryon_slot.replace("_", " "),
      ...preset,
    };
  };

  const selectSingleProduct = (product) => {
    setActiveOutfitMeta(null);
    setLayers([makeLayerFromProduct(product)]);
    setActiveLayerIdx(0);
  };

  const loadOutfitLayers = (outfit) => {
    setActiveOutfitMeta(outfit);
    const nextLayers = (outfit.items || [])
      .filter((it) => it.product?.tryon_overlay_url)
      .map((it) => makeLayerFromProduct(it.product, it.role_label));
    setLayers(nextLayers);
    setActiveLayerIdx(0);
  };

  const toggleExtraLayer = (product) => {
    const existingIdx = layers.findIndex((l) => l.product.id === product.id);
    if (existingIdx >= 0) {
      const next = layers.filter((_, i) => i !== existingIdx);
      setLayers(next);
      setActiveLayerIdx(Math.max(0, next.length - 1));
    } else {
      const next = [...layers, makeLayerFromProduct(product)];
      setLayers(next);
      setActiveLayerIdx(next.length - 1);
    }
  };

  // Preload overlay and backdrop images cleanly
  const getCachedImage = useCallback((url) => {
    if (!url) return null;
    const cache = loadedImagesRef.current;
    if (cache.has(url)) {
      const entry = cache.get(url);
      return entry.loaded ? entry.img : null;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    const entry = { img, loaded: false };
    cache.set(url, entry);
    img.onload = () => {
      entry.loaded = true;
    };
    img.src = resolveMediaUrl(url);
    return null;
  }, []);

  // Cleanup camera & pose loop on unmount
  useEffect(() => {
    return () => {
      if (poseLoopRef.current) cancelAnimationFrame(poseLoopRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (poseLoopRef.current) {
      cancelAnimationFrame(poseLoopRef.current);
      poseLoopRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setLatestPose(null);
  }, []);

  const startCamera = async () => {
    setCameraError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        "Your browser does not support live camera access (MediaDevices API). Please try Studio Photo Mode below or switch to Chrome, Edge, or Safari over HTTPS/localhost."
      );
      return;
    }

    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setBackdropUrl("");
      setCameraActive(true);
    } catch (err) {
      let message = "Unable to initialize camera.";
      if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
        message =
          "Camera permission was denied. Please allow camera access in your browser address bar, or upload a photo / choose a Studio Model below to preview garments.";
      } else if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
        message =
          "No webcam or camera device was detected on this system. You can still test the complete Virtual Try-On using Studio Photo Mode below.";
      } else if (err?.name === "NotReadableError") {
        message =
          "Your camera is currently in use by another application. Close the other app or use Studio Photo Mode below.";
      }
      setCameraError(message);
    } finally {
      setCameraStarting(false);
    }
  };

  // Optional MediaPipe PoseLandmarker loader (gracefully degrades if offline)
  const togglePoseDetection = async () => {
    if (poseEnabled) {
      setPoseEnabled(false);
      setLatestPose(null);
      return;
    }
    if (!cameraActive) {
      showToast("Start your live camera first to enable pose-assisted alignment.", "error");
      return;
    }
    if (poseLandmarkerRef.current) {
      setPoseEnabled(true);
      return;
    }
    setPoseStatus("loading");
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm"
      );
      const landmarker = await vision.PoseLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
      });
      poseLandmarkerRef.current = landmarker;
      setPoseStatus("active");
      setPoseEnabled(true);
      showToast("Pose-assisted alignment enabled.");
    } catch {
      setPoseStatus("unavailable");
      setPoseEnabled(false);
      showToast(
        "AI Pose model unavailable offline—manual drag & slider controls remain active.",
        "error"
      );
    }
  };

  // Render live composite loop on HTML Canvas
  useEffect(() => {
    let rafId;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      const cw = canvas.width;
      const ch = canvas.height;

      // Clear & background
      ctx.fillStyle = "#F7EFE7";
      ctx.fillRect(0, 0, cw, ch);

      const video = videoRef.current;
      if (cameraActive && video && video.readyState >= 2) {
        // Draw webcam frame with aspect-cover
        const vw = video.videoWidth || cw;
        const vh = video.videoHeight || ch;
        const scale = Math.max(cw / vw, ch / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        const dx = (cw - dw) / 2;
        const dy = (ch - dh) / 2;

        ctx.save();
        if (mirrorCamera) {
          ctx.translate(cw, 0);
          ctx.scale(-1, 1);
        }
        ctx.drawImage(video, dx, dy, dw, dh);
        ctx.restore();

        // Run pose detection if enabled
        if (poseEnabled && poseLandmarkerRef.current) {
          try {
            const res = poseLandmarkerRef.current.detectForVideo(video, performance.now());
            const lm = res?.landmarks?.[0];
            if (lm && lm[11] && lm[12] && lm[23] && lm[24]) {
              const lShoulder = lm[11];
              const rShoulder = lm[12];
              const lHip = lm[23];
              const rHip = lm[24];

              const sx = (lShoulder.x + rShoulder.x) / 2;
              const sy = (lShoulder.y + rShoulder.y) / 2;
              const hx = (lHip.x + rHip.x) / 2;
              const hy = (lHip.y + rHip.y) / 2;
              const shoulderSpan = Math.hypot(
                lShoulder.x - rShoulder.x,
                lShoulder.y - rShoulder.y
              );

              setLatestPose({
                shoulderCenterX: mirrorCamera ? 1 - sx : sx,
                torsoCenterY: (sy + hy) / 2,
                hipCenterX: mirrorCamera ? 1 - hx : hx,
                hipCenterY: hy,
                shoulderSpan,
              });
            }
          } catch {
            // Skip frame on transient detection error
          }
        }
      } else if (backdropUrl) {
        const bgImg = getCachedImage(backdropUrl);
        if (bgImg) {
          const scale = Math.max(cw / bgImg.width, ch / bgImg.height);
          const dw = bgImg.width * scale;
          const dh = bgImg.height * scale;
          ctx.drawImage(bgImg, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
        }
      } else {
        // Subtle atelier silhouette guide when camera is off
        ctx.strokeStyle = "rgba(183, 110, 121, 0.25)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.ellipse(cw / 2, ch * 0.2, cw * 0.085, ch * 0.08, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(cw * 0.3, ch * 0.3, cw * 0.4, ch * 0.48, 36);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "#81777A";
        ctx.font = "500 14px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(
          "Click 'Start Camera' above or choose Studio Photo Mode",
          cw / 2,
          ch * 0.87
        );
      }

      // Draw clothing & accessory overlay layers (ordered bottom -> top -> outerwear -> accessories)
      const slotOrder = {
        bottom: 1,
        full: 2,
        top: 3,
        outerwear: 4,
        accessory_bag: 5,
        accessory_jewelry: 6,
      };
      const sortedLayers = [...layers].sort(
        (a, b) => (slotOrder[a.product.tryon_slot] || 3) - (slotOrder[b.product.tryon_slot] || 3)
      );

      for (const layer of sortedLayers) {
        const overlayUrl = layer.product.tryon_overlay_url || layer.product.primary_image;
        const img = getCachedImage(overlayUrl);
        if (!img) continue;

        let targetX = layer.x;
        let targetY = layer.y;
        let targetScale = layer.scale;

        if (poseEnabled && latestPose) {
          const slot = layer.product.tryon_slot;
          if (slot === "top" || slot === "outerwear") {
            targetX = latestPose.shoulderCenterX + (layer.x - 0.5);
            targetY = latestPose.torsoCenterY + (layer.y - 0.43);
            targetScale = Math.max(0.28, Math.min(1.1, latestPose.shoulderSpan * 2.35 * (layer.scale / 0.54)));
          } else if (slot === "bottom") {
            targetX = latestPose.hipCenterX + (layer.x - 0.5);
            targetY = latestPose.hipCenterY + 0.16 + (layer.y - 0.72);
            targetScale = Math.max(0.28, Math.min(1.1, latestPose.shoulderSpan * 2.4 * (layer.scale / 0.56)));
          }
        }

        const drawW = cw * targetScale;
        const drawH = drawW * (img.height / img.width);

        ctx.save();
        ctx.globalAlpha = layer.opacity;
        ctx.translate(cw * targetX, ch * targetY);
        ctx.rotate((layer.rotation * Math.PI) / 180);
        ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

        // Highlight active layer outline faintly when dragging/adjusting
        if (layers[activeLayerIdx]?.product.id === layer.product.id && dragStateRef.current) {
          ctx.strokeStyle = "#E8A6B5";
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(-drawW / 2, -drawH / 2, drawW, drawH);
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    cameraActive,
    backdropUrl,
    mirrorCamera,
    layers,
    activeLayerIdx,
    poseEnabled,
    latestPose,
    getCachedImage,
  ]);

  // Pointer drag on canvas to move active garment
  const handlePointerDown = (e) => {
    if (!layers[activeLayerIdx]) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    dragStateRef.current = {
      startX: nx,
      startY: ny,
      origX: layers[activeLayerIdx].x,
      origY: layers[activeLayerIdx].y,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current || !layers[activeLayerIdx]) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const dx = nx - dragStateRef.current.startX;
    const dy = ny - dragStateRef.current.startY;
    updateActiveLayer({
      x: Math.max(0.08, Math.min(0.92, dragStateRef.current.origX + dx)),
      y: Math.max(0.08, Math.min(0.92, dragStateRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const updateActiveLayer = (patch) => {
    setLayers((prev) =>
      prev.map((layer, idx) => (idx === activeLayerIdx ? { ...layer, ...patch } : layer))
    );
  };

  const resetActivePosition = () => {
    const active = layers[activeLayerIdx];
    if (!active) return;
    const preset =
      DEFAULT_SLOT_TRANSFORMS[active.product.tryon_slot] || DEFAULT_SLOT_TRANSFORMS.top;
    updateActiveLayer(preset);
  };

  const handleCapturePhoto = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const outCanvas = document.createElement("canvas");
    outCanvas.width = canvas.width;
    outCanvas.height = canvas.height;
    const ctx = outCanvas.getContext("2d");
    ctx.drawImage(canvas, 0, 0);

    // Subtle MODAVÉ studio watermark bar
    ctx.fillStyle = "rgba(37, 33, 36, 0.72)";
    ctx.fillRect(0, outCanvas.height - 46, outCanvas.width, 46);
    ctx.fillStyle = "#FFF9F5";
    ctx.font = "600 16px 'Cormorant Garamond', Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText("MODAVÉ  •  VIRTUAL TRY-ON STUDIO", 20, outCanvas.height - 18);

    setCapturedDataUrl(outCanvas.toDataURL("image/png"));
  };

  const handleUploadPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    const url = URL.createObjectURL(file);
    setBackdropUrl(url);
    setCameraError("");
  };

  const handleAddActiveToCart = async () => {
    if (!isAuthenticated) {
      showToast("Please sign in to add items to your bag.", "error");
      navigate("/login?next=/try-on");
      return;
    }
    if (activeOutfitMeta) {
      await addOutfit(activeOutfitMeta.id);
      return;
    }
    const current = layers[activeLayerIdx]?.product;
    if (!current) return;
    const variant = current.variants?.find((v) => v.stock_quantity > 0);
    if (!variant) {
      showToast("Selected piece is currently out of stock.", "error");
      return;
    }
    await addItem(current.id, variant.id, 1);
  };

  const activeLayer = layers[activeLayerIdx] || null;

  const filteredProducts = products.filter((p) => {
    if (catalogTab === "all") return true;
    if (catalogTab === "top") return p.tryon_slot === "top" || p.tryon_slot === "outerwear";
    if (catalogTab === "bottom") return p.tryon_slot === "bottom";
    if (catalogTab === "accessory") return p.tryon_slot.startsWith("accessory");
    return true;
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-modave-border pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-modave-cream px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-modave-rose">
            <Sparkles className="h-3.5 w-3.5" />
            Live Studio Overlay Preview (MVP)
          </span>
          <h1 className="mt-2 font-serif text-3xl font-semibold text-modave-ink sm:text-4xl">
            MODAVÉ Virtual Try-On Studio
          </h1>
          <p className="mt-1 max-w-2xl text-xs text-modave-muted sm:text-sm">
            Preview transparent garment overlays over your live webcam or studio portrait. Drag
            garments directly on the mirror, fine-tune scale &amp; alignment, layer complete
            outfits, and capture your look.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              disabled={cameraStarting}
              className="inline-flex items-center gap-2 rounded-full bg-modave-rose px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white shadow-sm transition hover:bg-modave-ink disabled:opacity-60"
            >
              <Camera className="h-4 w-4" />
              {cameraStarting ? "Starting Camera..." : "Start Camera"}
            </button>
          ) : (
            <button
              type="button"
              onClick={stopCamera}
              className="inline-flex items-center gap-2 rounded-full border border-modave-ink bg-modave-ink px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-red-700 hover:border-red-700"
            >
              <CameraOff className="h-4 w-4" />
              Stop Camera
            </button>
          )}

          <button
            type="button"
            onClick={togglePoseDetection}
            disabled={poseStatus === "loading"}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-semibold tracking-wider transition ${
              poseEnabled
                ? "border-modave-rose bg-modave-pink/30 text-modave-ink"
                : "border-modave-border bg-white text-modave-ink hover:border-modave-rose"
            }`}
          >
            <Wand2 className="h-3.5 w-3.5 text-modave-rose" />
            {poseStatus === "loading"
              ? "Loading Pose..."
              : poseEnabled
              ? "Pose Align: ON"
              : "Auto Pose Align"}
          </button>

          <button
            type="button"
            onClick={handleCapturePhoto}
            className="inline-flex items-center gap-2 rounded-full border border-modave-ink bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-modave-ink transition hover:bg-modave-cream"
          >
            <Download className="h-4 w-4 text-modave-rose" />
            Capture Photo
          </button>
        </div>
      </div>

      {/* Camera Error / Graceful Fallback Alert */}
      {cameraError && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">Camera Access Notice</p>
              <p className="mt-0.5">{cameraError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setBackdropUrl(STUDIO_BACKDROPS[0].url);
              setCameraError("");
            }}
            className="shrink-0 rounded-full bg-amber-900 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-white"
          >
            Use Studio Model
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* LEFT: LIVE MIRROR CANVAS + FIT CONTROLS */}
        <div className="space-y-4 lg:col-span-7">
          {/* Mirror Viewport */}
          <div className="relative overflow-hidden rounded-3xl border border-modave-border bg-[#F7EFE7] shadow-atelier">
            <video ref={videoRef} playsInline muted className="hidden" />
            <canvas
              ref={canvasRef}
              width={720}
              height={900}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className="aspect-[4/5] w-full cursor-grab touch-none active:cursor-grabbing"
            />

            {/* Mirror Overlay Pill */}
            <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#252124]/75 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-white backdrop-blur-xs">
                {cameraActive
                  ? "Live Camera Active"
                  : backdropUrl
                  ? "Studio Portrait Mode"
                  : "Preview Canvas"}
              </span>
              {layers.length > 0 && (
                <span className="rounded-full bg-white/90 px-3 py-1 text-[10px] font-semibold text-modave-ink backdrop-blur-xs">
                  <Move className="mr-1 inline h-3 w-3 text-modave-rose" />
                  Drag garment to position
                </span>
              )}
            </div>

            {cameraActive && (
              <button
                type="button"
                onClick={() => setMirrorCamera((m) => !m)}
                className="absolute right-4 top-4 rounded-full bg-white/85 px-3 py-1 text-[10px] font-semibold text-modave-ink backdrop-blur-xs hover:bg-white"
              >
                Mirror: {mirrorCamera ? "ON" : "OFF"}
              </button>
            )}
          </div>

          {/* Studio Photo Fallback Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-modave-border bg-white p-3.5">
            <div className="flex items-center gap-2 text-xs text-modave-muted">
              <ImageIcon className="h-4 w-4 text-modave-rose" />
              <span className="font-medium text-modave-ink">Studio Photo Mode:</span>
              {STUDIO_BACKDROPS.map((b, i) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setBackdropUrl(b.url);
                    setCameraError("");
                  }}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                    backdropUrl === b.url
                      ? "border-modave-rose bg-modave-cream text-modave-ink"
                      : "border-modave-border hover:border-modave-rose"
                  }`}
                >
                  Model {i + 1}
                </button>
              ))}
            </div>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-modave-border bg-[#FFF9F5] px-3 py-1.5 text-[11px] font-semibold text-modave-ink hover:border-modave-rose">
              <Upload className="h-3.5 w-3.5 text-modave-rose" />
              Upload Own Photo
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadPhoto}
                className="hidden"
              />
            </label>
          </div>

          {/* Active Layers & Manual Adjustment Controls */}
          <div className="rounded-2xl border border-modave-border bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-modave-border pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-modave-rose" />
                <h2 className="font-serif text-xl font-semibold text-modave-ink">
                  Active Garment Layers ({layers.length})
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetActivePosition}
                  disabled={!activeLayer}
                  className="inline-flex items-center gap-1 rounded-full border border-modave-border px-3 py-1 text-[11px] font-medium text-modave-ink hover:border-modave-rose disabled:opacity-40"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset Position
                </button>
                <button
                  type="button"
                  onClick={handleAddActiveToCart}
                  disabled={layers.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-full bg-modave-ink px-4 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white transition hover:bg-modave-rose disabled:opacity-40"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {activeOutfitMeta ? "Add Outfit to Cart" : "Add Piece to Cart"}
                </button>
              </div>
            </div>

            {/* Layer Pills */}
            {layers.length > 0 ? (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  {layers.map((layer, idx) => (
                    <div
                      key={`${layer.product.id}-${idx}`}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                        idx === activeLayerIdx
                          ? "border-modave-rose bg-modave-cream text-modave-ink"
                          : "border-modave-border bg-white text-modave-muted"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveLayerIdx(idx)}
                        className="truncate max-w-[180px]"
                      >
                        {layer.product.name}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = layers.filter((_, i) => i !== idx);
                          setLayers(next);
                          setActiveLayerIdx(Math.max(0, Math.min(activeLayerIdx, next.length - 1)));
                        }}
                        aria-label="Remove layer"
                        className="rounded-full p-0.5 text-modave-muted hover:text-red-600"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Fine-Tuning Sliders */}
                {activeLayer && (
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-modave-muted">
                        <span>Size / Scale</span>
                        <span>{Math.round(activeLayer.scale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.14"
                        max="1.05"
                        step="0.01"
                        value={activeLayer.scale}
                        onChange={(e) =>
                          updateActiveLayer({ scale: parseFloat(e.target.value) })
                        }
                        className="mt-1 w-full accent-[#B76E79]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-modave-muted">
                        <span>Tilt / Rotation</span>
                        <span>{activeLayer.rotation}&deg;</span>
                      </div>
                      <input
                        type="range"
                        min="-35"
                        max="35"
                        step="1"
                        value={activeLayer.rotation}
                        onChange={(e) =>
                          updateActiveLayer({ rotation: parseInt(e.target.value, 10) })
                        }
                        className="mt-1 w-full accent-[#B76E79]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-modave-muted">
                        <span>Horizontal Position</span>
                        <span>{Math.round(activeLayer.x * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="0.9"
                        step="0.01"
                        value={activeLayer.x}
                        onChange={(e) =>
                          updateActiveLayer({ x: parseFloat(e.target.value) })
                        }
                        className="mt-1 w-full accent-[#B76E79]"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] font-medium text-modave-muted">
                        <span>Vertical Position</span>
                        <span>{Math.round(activeLayer.y * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="0.9"
                        step="0.01"
                        value={activeLayer.y}
                        onChange={(e) =>
                          updateActiveLayer({ y: parseFloat(e.target.value) })
                        }
                        className="mt-1 w-full accent-[#B76E79]"
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="mt-3 text-xs text-modave-muted">
                Select any garment or curated outfit from the studio catalogue on the right.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT: SWITCH PRODUCT / TRY COMPLETE OUTFITS */}
        <div className="rounded-3xl border border-modave-border bg-white p-5 shadow-card lg:col-span-5">
          <h2 className="font-serif text-2xl font-semibold text-modave-ink">
            Switch Piece or Complete Outfit
          </h2>
          <p className="mt-1 text-xs text-modave-muted">
            Click a product to preview it solo, or use <strong>+ Layer</strong> to combine items.
          </p>

          {/* Tabs */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {[
              { id: "all", label: "All Pieces" },
              { id: "top", label: "Tops & Jackets" },
              { id: "bottom", label: "Bottoms" },
              { id: "accessory", label: "Accessories" },
              { id: "outfits", label: "Full Outfits" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setCatalogTab(t.id)}
                className={`rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                  catalogTab === t.id
                    ? "bg-modave-ink text-white"
                    : "border border-modave-border bg-[#FFF9F5] text-modave-ink hover:border-modave-rose"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Scrollable Selector List */}
          <div className="mt-4 max-h-[640px] space-y-3 overflow-y-auto pr-1">
            {catalogTab === "outfits"
              ? outfits.map((outfit) => {
                  const isActive = activeOutfitMeta?.id === outfit.id;
                  return (
                    <div
                      key={outfit.id}
                      className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                        isActive
                          ? "border-modave-rose bg-modave-cream/60"
                          : "border-modave-border bg-[#FFF9F5]/50 hover:border-modave-pink"
                      }`}
                    >
                      <img
                        src={resolveMediaUrl(outfit.image_url)}
                        alt={outfit.name}
                        className="h-20 w-16 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-modave-rose">
                          {outfit.style_tag}
                        </span>
                        <h3 className="truncate font-serif text-lg font-semibold text-modave-ink">
                          {outfit.name}
                        </h3>
                        <p className="text-xs text-modave-muted">
                          {outfit.items?.length} pieces • {formatCurrency(outfit.bundle_price)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => loadOutfitLayers(outfit)}
                        className="shrink-0 rounded-full bg-modave-ink px-3.5 py-2 text-[11px] font-semibold text-white hover:bg-modave-rose"
                      >
                        Try Look
                      </button>
                    </div>
                  );
                })
              : filteredProducts.map((p) => {
                  const inLayers = layers.some((l) => l.product.id === p.id);
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-3 rounded-2xl border p-3 transition ${
                        inLayers
                          ? "border-modave-rose bg-modave-cream/60"
                          : "border-modave-border bg-[#FFF9F5]/50 hover:border-modave-pink"
                      }`}
                    >
                      <img
                        src={resolveMediaUrl(p.primary_image)}
                        alt={p.name}
                        className="h-18 w-14 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-modave-muted">
                          {p.category_name}
                        </p>
                        <h3 className="truncate font-serif text-base font-semibold text-modave-ink">
                          {p.name}
                        </h3>
                        <p className="text-xs font-semibold text-modave-rose">
                          {formatCurrency(p.effective_price)}
                        </p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => selectSingleProduct(p)}
                          className="rounded-full bg-modave-ink px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white hover:bg-modave-rose"
                        >
                          Switch
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleExtraLayer(p)}
                          className={`rounded-full border px-3 py-1 text-[10px] font-semibold transition ${
                            inLayers
                              ? "border-modave-rose bg-modave-rose text-white"
                              : "border-modave-border bg-white text-modave-ink hover:border-modave-rose"
                          }`}
                        >
                          {inLayers ? (
                            <>
                              <Check className="mr-0.5 inline h-3 w-3" /> Layered
                            </>
                          ) : (
                            "+ Layer"
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
          </div>
        </div>
      </div>

      {/* Snapshot Modal */}
      {capturedDataUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-modave-ink/60 p-4 backdrop-blur-xs">
          <div className="relative w-full max-w-md rounded-3xl border border-modave-border bg-[#FFF9F5] p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setCapturedDataUrl("")}
              aria-label="Close snapshot"
              className="absolute right-4 top-4 rounded-full p-1.5 text-modave-muted hover:bg-modave-cream"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="font-serif text-2xl font-semibold text-modave-ink">
              Your Virtual Look
            </h3>
            <p className="mt-1 text-xs text-modave-muted">
              Captured locally on your device—download or keep styling.
            </p>
            <img
              src={capturedDataUrl}
              alt="Captured Virtual Try-On"
              className="mt-4 w-full rounded-2xl border border-modave-border shadow-card"
            />
            <div className="mt-5 flex gap-3">
              <a
                href={capturedDataUrl}
                download={`modave-look-${Date.now()}.png`}
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-modave-ink py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-modave-rose"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </a>
              <button
                type="button"
                onClick={() => setCapturedDataUrl("")}
                className="rounded-full border border-modave-border bg-white px-5 py-3 text-xs font-semibold text-modave-ink"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
