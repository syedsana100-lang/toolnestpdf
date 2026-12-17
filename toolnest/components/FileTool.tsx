"use client";
import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import type { Def, Out } from "./toolDefs";

const formatSize = (n: number) =>
  n < 1048576 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1048576).toFixed(2) + " MB";

type Step = "upload" | "workspace" | "complete";
type QualityPreset = "Extreme" | "Recommended" | "Less";

interface PreviewState {
  loading: boolean;
  imageUrl: string | null;
  htmlPreview: string | null;
  textPreview: string | null;
  pageCount: number;
  estimatedSize: number | null;
  label: string;
}

export default function FileTool({
  def,
  slug,
  title,
  description,
}: {
  def: Def;
  slug: string;
  title: string;
  description?: string;
}) {
  const [step, setStep] = useState<Step>("upload");
  const [files, setFiles] = useState<File[]>([]);
  const [o, setO] = useState<Record<string, string>>(() =>
    Object.fromEntries((def.opts ?? []).map((x) => [x.id, x.def]))
  );
  const [preset, setPreset] = useState<QualityPreset>("Recommended");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [out, setOut] = useState<Out[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [plusHover, setPlusHover] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [savedRatio, setSavedRatio] = useState<{ before: number; after: number } | null>(null);
  const [zoomPreview, setZoomPreview] = useState(false);

  // Cloud Picker Modal state (for Google Drive & Dropbox)
  const [cloudModal, setCloudModal] = useState<"Google Drive" | "Dropbox" | null>(null);
  const [cloudUrl, setCloudUrl] = useState("");
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState("");

  // Live Converted Output Preview state
  const [preview, setPreview] = useState<PreviewState>({
    loading: false,
    imageUrl: null,
    htmlPreview: null,
    textPreview: null,
    pageCount: 1,
    estimatedSize: null,
    label: "",
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const urls = useMemo(() => out.map((x) => URL.createObjectURL(x.blob)), [out]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const min = def.min ?? 1;
  const isPdfInput = def.accept.includes("pdf");
  const isCompressTool = slug.includes("compress");

  const getStep1Heading = () => {
    const clean = title.trim();
    if (/file|files|pdf|word|jpg|excel|ppt|image|images|html|markdown|forms/i.test(clean)) {
      return isPdfInput && !/file|files/i.test(clean) ? `${clean} file` : clean;
    }
    return `${clean} file`;
  };

  const getSelectBtnLabel = () => {
    if (isPdfInput) return def.multi ? "Select PDF files" : "Select PDF file";
    return def.multi ? "Select files" : "Select file";
  };

  const getOutputFormatLabel = () => {
    if (slug.includes("to-word")) return "WORD";
    if (slug.includes("to-excel")) return "EXCEL";
    if (slug.includes("to-powerpoint")) return "POWERPOINT";
    if (slug.includes("to-jpg")) return "JPG";
    if (slug.includes("to-markdown")) return "MARKDOWN";
    if (slug.includes("ocr")) return "TEXT";
    if (slug.includes("compare")) return "REPORT";
    if (def.accept.startsWith("image") && !slug.includes("to-pdf")) return "IMAGE";
    return "PDF";
  };

  const getStep3Heading = () => {
    if (isCompressTool) return "Your PDF has been compressed";
    if (slug.includes("merge")) return "Your PDFs have been merged";
    if (slug.includes("split")) return "Your PDF has been split";
    const fmt = getOutputFormatLabel();
    if (fmt === "WORD") return "Your PDF has been converted to an editable WORD document";
    if (fmt === "EXCEL") return "Your PDF has been converted to an EXCEL spreadsheet";
    if (fmt === "POWERPOINT") return "Your PDF has been converted to a POWERPOINT presentation";
    if (fmt === "JPG") return "Your PDF has been converted to JPG images";
    return `Your ${title} task is complete`;
  };

  const generateLiveOutputPreview = useCallback(
    async (currentFiles: File[], currentOpts: Record<string, string>, currentPreset: QualityPreset) => {
      if (!currentFiles.length || currentFiles.length < min) return;
      if (slug === "ocr-pdf") {
        setPreview({
          loading: false,
          imageUrl: null,
          htmlPreview: null,
          textPreview: `Ready to extract ${currentOpts.lang || "English"} text from "${currentFiles[0].name}". Click "${def.btn}" to run OCR.`,
          pageCount: 1,
          estimatedSize: null,
          label: "TXT Text Output Preview",
        });
        return;
      }

      setPreview((p) => ({ ...p, loading: true }));
      try {
        const mergedOpts = { ...currentOpts };
        if (slug === "compress-pdf") mergedOpts.lv = currentPreset;
        const results = await def.run(currentFiles, mergedOpts, () => {});
        if (!results.length) return;

        const firstOut = results[0];
        const totalOutSize = results.reduce((acc, r) => acc + r.blob.size, 0);

        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
          previewUrlRef.current = null;
        }

        // 1. PDF Output -> Render crisp Page 1 thumbnail via pdfjs-dist
        if (firstOut.blob.type === "application/pdf" || firstOut.name.endsWith(".pdf")) {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url
          ).toString();
          const doc = await pdfjs.getDocument({
            data: new Uint8Array(await firstOut.blob.arrayBuffer()),
          }).promise;
          const page = await doc.getPage(1);
          const vp = page.getViewport({ scale: 1.2 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(vp.width);
          canvas.height = Math.ceil(vp.height);
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;

          const imgBlob = await new Promise<Blob | null>((res) =>
            canvas.toBlob(res, "image/jpeg", 0.9)
          );
          if (imgBlob) {
            const url = URL.createObjectURL(imgBlob);
            previewUrlRef.current = url;
            setPreview({
              loading: false,
              imageUrl: url,
              htmlPreview: null,
              textPreview: null,
              pageCount: doc.numPages,
              estimatedSize: totalOutSize,
              label: `PDF Preview (${doc.numPages} ${doc.numPages === 1 ? "page" : "pages"})`,
            });
            return;
          }
        }

        // 2. Image Output -> Direct blob preview
        if (firstOut.blob.type.startsWith("image/")) {
          const url = URL.createObjectURL(firstOut.blob);
          previewUrlRef.current = url;
          setPreview({
            loading: false,
            imageUrl: url,
            htmlPreview: null,
            textPreview: null,
            pageCount: results.length,
            estimatedSize: totalOutSize,
            label: `${getOutputFormatLabel()} Preview`,
          });
          return;
        }

        // 3. Word (.docx) Output -> Render actual converted DOCX HTML via mammoth with full resume formatting styles
        if (firstOut.name.endsWith(".docx")) {
          const mod = await import("mammoth");
          const mammoth = mod.default ?? mod;
          const { value: html } = await mammoth.convertToHtml(
            { arrayBuffer: await firstOut.blob.arrayBuffer() },
            {
              styleMap: [
                "p[style-name='Heading 1'] => h1:fresh",
                "p[style-name='Heading 2'] => h2:fresh",
                "b => strong",
                "i => em",
                "u => u",
              ],
            }
          );
          const styledDocxHtml = `<div class="tn-docx-sheet">${html || "<p>(Empty document)</p>"}</div>`;
          setPreview({
            loading: false,
            imageUrl: null,
            htmlPreview: styledDocxHtml,
            textPreview: null,
            pageCount: 1,
            estimatedSize: totalOutSize,
            label: "WORD (.docx) Output Preview",
          });
          return;
        }

        // 4. Excel (.xlsx) Output -> Render spreadsheet table HTML
        if (firstOut.name.endsWith(".xlsx")) {
          const X = await import("xlsx");
          const wb = X.read(await firstOut.blob.arrayBuffer(), { type: "array" });
          const firstSheet = wb.Sheets[wb.SheetNames[0]];
          const tableHtml = X.utils.sheet_to_html(firstSheet, { editable: false });
          setPreview({
            loading: false,
            imageUrl: null,
            htmlPreview: tableHtml,
            textPreview: null,
            pageCount: wb.SheetNames.length,
            estimatedSize: totalOutSize,
            label: `EXCEL (.xlsx) Preview (${wb.SheetNames.length} sheets)`,
          });
          return;
        }

        // 5. PowerPoint (.pptx) Output -> Render Slide 1 preview from source PDF
        if (firstOut.name.endsWith(".pptx") && currentFiles[0]?.type === "application/pdf") {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url
          ).toString();
          const doc = await pdfjs.getDocument({
            data: new Uint8Array(await currentFiles[0].arrayBuffer()),
          }).promise;
          const page = await doc.getPage(1);
          const vp = page.getViewport({ scale: 1.0 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.ceil(vp.width);
          canvas.height = Math.ceil(vp.height);
          const ctx = canvas.getContext("2d")!;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: vp }).promise;
          const imgBlob = await new Promise<Blob | null>((res) =>
            canvas.toBlob(res, "image/jpeg", 0.88)
          );
          if (imgBlob) {
            const url = URL.createObjectURL(imgBlob);
            previewUrlRef.current = url;
            setPreview({
              loading: false,
              imageUrl: url,
              htmlPreview: null,
              textPreview: null,
              pageCount: doc.numPages,
              estimatedSize: totalOutSize,
              label: `PowerPoint Slide 1 of ${doc.numPages}`,
            });
            return;
          }
        }

        // 6. Text / Markdown / Comparison Report
        const txt = await firstOut.blob.text();
        setPreview({
          loading: false,
          imageUrl: null,
          htmlPreview: null,
          textPreview: txt.slice(0, 2500),
          pageCount: 1,
          estimatedSize: totalOutSize,
          label: `${getOutputFormatLabel()} Output Preview`,
        });
      } catch (err) {
        setPreview((p) => ({ ...p, loading: false }));
        setMsg(err instanceof Error ? err.message : "Could not generate preview.");
      }
    },
    [def, min, slug]
  );

  useEffect(() => {
    if (step !== "workspace" || files.length < min) return;
    const timer = setTimeout(() => {
      generateLiveOutputPreview(files, o, preset);
    }, 200);
    return () => clearTimeout(timer);
  }, [step, files, o, preset, min, generateLiveOutputPreview]);

  const handleFilesAdded = (l: FileList | File[] | null) => {
    if (!l) return;
    const incoming = Array.from(l);
    if (!incoming.length) return;
    setFiles((prev) => (def.multi ? [...prev, ...incoming] : [incoming[0]]));
    setOut([]);
    setMsg("");
    setStep("workspace");
  };

  const moveFile = (i: number, dir: number) => {
    const next = [...files];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    setFiles(next);
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      if (next.length === 0) setStep("upload");
      return next;
    });
  };

  const openCloudPicker = (source: "Google Drive" | "Dropbox") => {
    setCloudError("");
    setCloudUrl("");
    setCloudModal(source);
  };

  const handleCloudUrlImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cloudUrl.trim();
    if (!raw) {
      setCloudError(`Paste a valid ${cloudModal} file share link.`);
      return;
    }
    setCloudLoading(true);
    setCloudError("");
    try {
      let fetchUrl = raw;
      let fallbackName = isPdfInput ? "cloud-document.pdf" : "cloud-file";

      const driveMatch = raw.match(/drive\.google\.com\/file\/d\/([^/]+)/);
      if (driveMatch) {
        fetchUrl = `https://drive.google.com/uc?export=download&id=${driveMatch[1]}`;
        fallbackName = `drive-${driveMatch[1].slice(0, 6)}.pdf`;
      }

      if (raw.includes("dropbox.com")) {
        fetchUrl = raw.replace("www.dropbox.com", "dl.dropboxusercontent.com").replace("?dl=0", "?dl=1");
        const seg = raw.split("/").pop()?.split("?")[0];
        if (seg) fallbackName = decodeURIComponent(seg);
      }

      const resp = await fetch(fetchUrl);
      if (!resp.ok) throw new Error("Could not download from that link. Make sure link sharing is set to 'Anyone with the link'.");
      const blob = await resp.blob();
      const importedFile = new File([blob], fallbackName, {
        type: blob.type || (isPdfInput ? "application/pdf" : "application/octet-stream"),
      });
      setCloudModal(null);
      handleFilesAdded([importedFile]);
    } catch (err) {
      setCloudError(
        err instanceof Error
          ? err.message
          : `Unable to fetch file from ${cloudModal}. Ensure public link access is enabled.`
      );
    } finally {
      setCloudLoading(false);
    }
  };

  const triggerAutoDownload = async (items: Out[]) => {
    if (!items.length) return;
    if (items.length === 1) {
      const u = URL.createObjectURL(items[0].blob);
      const a = document.createElement("a");
      a.href = u;
      a.download = items[0].name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    } else {
      const JSZip = (await import("jszip")).default;
      const z = new JSZip();
      items.forEach((x) => z.file(x.name, x.blob));
      const zipBlob = await z.generateAsync({ type: "blob" });
      const u = URL.createObjectURL(zipBlob);
      const a = document.createElement("a");
      a.href = u;
      a.download = `toolnest-${slug}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(u), 1500);
    }
  };

  const selectQualityPreset = (level: QualityPreset) => {
    setPreset(level);
    if (slug === "compress-pdf") {
      setO((prev) => ({ ...prev, lv: level }));
    } else if (slug === "compress-image") {
      const q = level === "Extreme" ? "40" : level === "Less" ? "90" : "70";
      setO((prev) => ({ ...prev, q }));
    } else if (slug === "pdf-to-jpg") {
      const q = level === "Less" ? "High (200 DPI)" : "Good (150 DPI)";
      setO((prev) => ({ ...prev, q }));
    }
  };

  const handleRun = async () => {
    if (files.length < min) {
      setMsg(`Please select at least ${min} files.`);
      return;
    }
    setBusy(true);
    setMsg("");
    setOut([]);
    try {
      const mergedOpts = { ...o };
      if (slug === "compress-pdf") mergedOpts.lv = preset;
      const results = await def.run(files, mergedOpts, setMsg);
      setOut(results);

      const before = files.reduce((sum, f) => sum + f.size, 0);
      const after = results.reduce((sum, x) => sum + x.blob.size, 0);
      setSavedRatio({ before, after });
      setMsg("");
      setStep("complete");

      await triggerAutoDownload(results);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Something went wrong. Please try another file.");
    } finally {
      setBusy(false);
    }
  };

  const handleManualDownload = async () => {
    if (!out.length) return;
    await triggerAutoDownload(out);
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard?.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setOut([]);
    setMsg("");
    setSavedRatio(null);
    setZoomPreview(false);
    setStep("upload");
  };

  const extraOpts = (def.opts ?? []).filter((opt) => !(slug === "compress-pdf" && opt.id === "lv"));

  return (
    <div className="tn-flow">
      <input
        ref={fileInputRef}
        className="sr"
        type="file"
        accept={def.accept}
        multiple={def.multi}
        capture={def.capture ? "environment" : undefined}
        onChange={(e) => {
          handleFilesAdded(e.target.files);
          e.target.value = "";
        }}
      />

      {/* CLOUD PICKER MODAL */}
      {cloudModal && (
        <div className="tn-modal-backdrop" onClick={() => setCloudModal(null)}>
          <div className="tn-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tn-modal-head">
              <div className="tn-modal-title">
                {cloudModal === "Google Drive" ? <DriveSvg /> : <DropboxSvg />}
                <span>Import from {cloudModal}</span>
              </div>
              <button
                type="button"
                className="tn-modal-close"
                onClick={() => setCloudModal(null)}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <p className="tn-modal-desc">
              Paste your shared <strong>{cloudModal}</strong> file link below to load it directly into ToolNest:
            </p>
            <form onSubmit={handleCloudUrlImport}>
              <input
                type="url"
                className="tn-modal-input"
                placeholder={
                  cloudModal === "Google Drive"
                    ? "https://drive.google.com/file/d/..."
                    : "https://www.dropbox.com/s/..."
                }
                value={cloudUrl}
                onChange={(e) => setCloudUrl(e.target.value)}
                required
                autoFocus
              />
              {cloudError && <p className="tn-modal-err">{cloudError}</p>}
              <div className="tn-modal-actions">
                <button
                  type="button"
                  className="tn-modal-cancel"
                  onClick={() => setCloudModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="tn-modal-submit"
                  disabled={cloudLoading}
                >
                  {cloudLoading ? "Importing..." : `Import from ${cloudModal}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FULLSCREEN ZOOM PREVIEW MODAL */}
      {zoomPreview && (
        <div className="tn-modal-backdrop" onClick={() => setZoomPreview(false)}>
          <div className="tn-zoom-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tn-modal-head">
              <span className="tn-modal-title">
                {preview.label || `${getOutputFormatLabel()} Final Output Preview`}
              </span>
              <button
                type="button"
                className="tn-modal-close"
                onClick={() => setZoomPreview(false)}
                aria-label="Close preview"
              >
                ✕
              </button>
            </div>
            <div className="tn-zoom-body">
              {preview.imageUrl ? (
                <img src={preview.imageUrl} alt="Full output preview" className="tn-zoom-img" />
              ) : preview.htmlPreview ? (
                <div
                  className="tn-preview-doc-html"
                  dangerouslySetInnerHTML={{ __html: preview.htmlPreview }}
                />
              ) : preview.textPreview ? (
                <pre className="tn-preview-text">{preview.textPreview}</pre>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          STEP 1: INITIAL UPLOAD HERO SCREEN
         ===================================================================== */}
      {step === "upload" && (
        <div
          className={`tn-step1 ${isDragging ? "dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesAdded(e.dataTransfer.files);
          }}
        >
          <h1 className="tn-s1-title">{getStep1Heading()}</h1>
          <p className="tn-s1-sub">
            {description || "Process your documents online quickly with maximal quality."}
          </p>

          <div className="tn-s1-actions">
            <button
              type="button"
              className="tn-s1-mainbtn"
              onClick={() => fileInputRef.current?.click()}
            >
              {getSelectBtnLabel()}
            </button>

            <div className="tn-s1-cloud">
              <button
                type="button"
                className="tn-circle-btn"
                title="Select PDF from Google Drive"
                aria-label="Select PDF from Google Drive"
                onClick={() => openCloudPicker("Google Drive")}
              >
                <DriveSvg />
              </button>
              <button
                type="button"
                className="tn-circle-btn"
                title="Select PDF from Dropbox"
                aria-label="Select PDF from Dropbox"
                onClick={() => openCloudPicker("Dropbox")}
              >
                <DropboxSvg />
              </button>
            </div>
          </div>

          <p className="tn-s1-hint">
            {isPdfInput ? "or drop PDF here" : "or drop files here"}
          </p>
        </div>
      )}

      {/* =====================================================================
          STEP 2: ILOVEPDF-STYLE CENTERED DOCUMENT CARD + REAL OUTPUT THUMBNAIL
         ===================================================================== */}
      {step === "workspace" && (
        <div className="tn-step2">
          <div
            className="tn-s2-canvas"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesAdded(e.dataTransfer.files);
            }}
          >
            {/* Top-Left Live Preview Status Badge */}
            <div className="tn-s2-topmeta">
              <span className="tn-preview-pill">
                {preview.loading
                  ? "Rendering preview..."
                  : preview.label || `${getOutputFormatLabel()} Output Ready`}
              </span>
              {preview.estimatedSize && !preview.loading && (
                <span className="tn-preview-size">
                  Est. size: <strong>{formatSize(preview.estimatedSize)}</strong>
                </span>
              )}
              {(preview.imageUrl || preview.htmlPreview || preview.textPreview) && !preview.loading && (
                <button
                  type="button"
                  className="tn-zoom-btn"
                  onClick={() => setZoomPreview(true)}
                >
                  Inspect Full Output
                </button>
              )}
            </div>

            {/* Top-Right '+' Button with Hover Menu */}
            <div
              className="tn-plus-wrap"
              onMouseEnter={() => setPlusHover(true)}
              onMouseLeave={() => setPlusHover(false)}
            >
              <button
                type="button"
                className="tn-plus-btn"
                aria-label="Add more files"
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="tn-plus-badge">{files.length}</span>
                <PlusSvg />
              </button>

              <div className={`tn-plus-menu ${plusHover ? "open" : ""}`}>
                <button
                  type="button"
                  className="tn-circle-btn md"
                  title="Upload from computer"
                  aria-label="Upload from computer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ComputerSvg />
                </button>
                <button
                  type="button"
                  className="tn-circle-btn md"
                  title="Select from Google Drive"
                  aria-label="Select from Google Drive"
                  onClick={() => openCloudPicker("Google Drive")}
                >
                  <DriveSvg />
                </button>
                <button
                  type="button"
                  className="tn-circle-btn md"
                  title="Select from Dropbox"
                  aria-label="Select from Dropbox"
                  onClick={() => openCloudPicker("Dropbox")}
                >
                  <DropboxSvg />
                </button>
              </div>
            </div>

            {/* Centered iLovePDF-style White Document Cards with Real Rendered Output Thumbnail */}
            <div className="tn-cards-center">
              {files.map((file, idx) => (
                <div key={`${file.name}-${idx}`} className="tn-ilove-card">
                  <div className="tn-ilove-card-tools">
                    {def.multi && files.length > 1 && (
                      <>
                        <button type="button" title="Move left" onClick={() => moveFile(idx, -1)}>
                          ←
                        </button>
                        <button type="button" title="Move right" onClick={() => moveFile(idx, 1)}>
                          →
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      title="Remove file"
                      aria-label="Remove file"
                      onClick={() => removeFile(idx)}
                    >
                      ✕
                    </button>
                  </div>

                  {/* Actual Rendered Output Page / Document Thumbnail */}
                  <div
                    className="tn-ilove-thumb"
                    onClick={() => setZoomPreview(true)}
                    title="Click to inspect full converted output"
                  >
                    {idx === 0 && preview.loading ? (
                      <div className="tn-thumb-loading">
                        <div className="tn-spinner" />
                      </div>
                    ) : idx === 0 && preview.imageUrl ? (
                      <img
                        src={preview.imageUrl}
                        alt={file.name}
                        className="tn-ilove-thumb-img"
                      />
                    ) : idx === 0 && preview.htmlPreview ? (
                      <div
                        className="tn-ilove-thumb-html"
                        dangerouslySetInnerHTML={{ __html: preview.htmlPreview }}
                      />
                    ) : idx === 0 && preview.textPreview ? (
                      <pre className="tn-ilove-thumb-text">{preview.textPreview}</pre>
                    ) : (
                      <div className="tn-ilove-thumb-fallback">
                        <span>{file.name.split(".").pop()?.toUpperCase() || "FILE"}</span>
                        <small>{formatSize(file.size)}</small>
                      </div>
                    )}
                  </div>

                  <div className="tn-ilove-filename" title={file.name}>
                    {file.name}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Settings Sidebar (Compact height so button is always visible) */}
          <aside className="tn-s2-sidebar">
            <div className="tn-s2-side-scroll">
              <h2 className="tn-s2-side-title">
                {isCompressTool ? "Compression level" : `${title} options`}
              </h2>

              <div className="tn-presets">
                {(
                  [
                    {
                      id: "Extreme",
                      title: isCompressTool ? "Extreme compression" : "Extreme mode",
                      desc: "Less quality, high compression",
                    },
                    {
                      id: "Recommended",
                      title: isCompressTool ? "Recommended compression" : "Recommended mode",
                      desc: "Good quality, good compression",
                    },
                    {
                      id: "Less",
                      title: "Less compression",
                      desc: "High quality, less compression",
                    },
                  ] as const
                ).map((item) => {
                  const active = preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`tn-preset-card ${active ? "active" : ""}`}
                      onClick={() => selectQualityPreset(item.id)}
                    >
                      <span className={`tn-radio ${active ? "checked" : ""}`}>
                        {active && <span className="tn-radio-dot" />}
                      </span>
                      <span className="tn-preset-text">
                        <strong>{item.title}</strong>
                        <small>{item.desc}</small>
                      </span>
                    </button>
                  );
                })}
              </div>

              {extraOpts.length > 0 && (
                <div className="tn-extra-opts">
                  {extraOpts.map((x) => (
                    <div key={x.id} className="tn-opt-group">
                      <label className="f" htmlFor={x.id}>
                        {x.label}
                        {x.type === "range" ? `: ${o[x.id]}` : ""}
                      </label>
                      {x.type === "select" ? (
                        <select
                          className="in"
                          id={x.id}
                          value={o[x.id]}
                          onChange={(e) => setO({ ...o, [x.id]: e.target.value })}
                        >
                          {x.choices?.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      ) : x.type === "sign" ? (
                        <SignPad onChange={(d) => setO({ ...o, [x.id]: d })} />
                      ) : (
                        <input
                          className={x.type === "range" ? "rg" : "in"}
                          id={x.id}
                          type={x.type}
                          min={x.min}
                          max={x.max}
                          value={o[x.id]}
                          onChange={(e) => setO({ ...o, [x.id]: e.target.value })}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {msg && (
                <div className="tn-error-msg" role="status">
                  {msg}
                </div>
              )}
            </div>

            <div className="tn-s2-side-footer">
              <button
                type="button"
                className="tn-s2-actionbtn"
                disabled={busy || files.length < min}
                onClick={handleRun}
              >
                <span>{busy ? "Processing..." : def.btn}</span>
                {!busy && <ArrowCircleRightSvg />}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* =====================================================================
          STEP 3: COMPLETE, DOWNLOAD & TOOLNEST TRUST SECTION
         ===================================================================== */}
      {step === "complete" && (
        <div className="tn-step3">
          <div className="tn-s3-top">
            <h1 className="tn-s3-title">{getStep3Heading()}</h1>

            {savedRatio && savedRatio.after < savedRatio.before && (
              <p className="tn-s3-saved">
                Your file is now{" "}
                <strong>
                  {Math.max(1, Math.round((1 - savedRatio.after / savedRatio.before) * 100))}%
                  smaller
                </strong>{" "}
                ({formatSize(savedRatio.before)} → {formatSize(savedRatio.after)})
              </p>
            )}

            <div className="tn-s3-controls">
              <button
                type="button"
                className="tn-back-btn"
                title="Back to editor"
                aria-label="Back to editor"
                onClick={() => setStep("workspace")}
              >
                <ArrowLeftSvg />
              </button>

              <button
                type="button"
                className="tn-s3-dlbtn"
                onClick={handleManualDownload}
              >
                <DownloadSvg />
                <span>Download {getOutputFormatLabel()}</span>
              </button>

              <div className="tn-s3-mini-grid">
                <button
                  type="button"
                  className="tn-circle-btn sm"
                  title="Save to Google Drive"
                  aria-label="Save to Google Drive"
                  onClick={() => openCloudPicker("Google Drive")}
                >
                  <DriveSvg />
                </button>
                <button
                  type="button"
                  className="tn-circle-btn sm"
                  title={copiedLink ? "Link copied!" : "Copy link"}
                  aria-label="Copy link"
                  onClick={handleCopyLink}
                >
                  <LinkSvg />
                </button>
                <button
                  type="button"
                  className="tn-circle-btn sm"
                  title="Save to Dropbox"
                  aria-label="Save to Dropbox"
                  onClick={() => openCloudPicker("Dropbox")}
                >
                  <DropboxSvg />
                </button>
                <button
                  type="button"
                  className="tn-circle-btn sm"
                  title="Delete & start over"
                  aria-label="Delete and start over"
                  onClick={handleReset}
                >
                  <TrashSvg />
                </button>
              </div>
            </div>

            {copiedLink && <p className="tn-copied-msg">Link copied to clipboard!</p>}

            <div className="tn-app-banner">
              <div className="tn-app-banner-left">
                <span className="tn-app-icon">
                  <ComputerSvg />
                </span>
                <span>
                  Work offline and enjoy powerful batch editing with{" "}
                  <strong>ToolNest Desktop App</strong>.
                </span>
              </div>
              <button type="button" className="tn-app-cta" onClick={handleReset}>
                Get the App
              </button>
            </div>

            <div className="tn-security-card">
              <h3>Secure. Private. In your control</h3>
              <p>
                For years, ToolNest has securely processed documents with no storage, no
                tracking, and complete privacy. Your files are always handled safely and
                automatically deleted after 2 hours. <a href="/privacy">Learn more</a>
              </p>
              <div className="tn-badges">
                <span>
                  <ShieldSvg /> ISO 27001
                </span>
                <span>
                  <LockSvg /> SECURE SSL ENCRYPTION
                </span>
                <span>
                  <PdfBadgeSvg /> PDF ASSOCIATION
                </span>
              </div>
            </div>
          </div>

          <div className="tn-s3-bottom">
            <h2>The PDF software trusted by millions of users</h2>
            <p>
              ToolNest is your number 1 web app for editing PDF with ease. Enjoy all the tools
              you need to work efficiently with your digital documents while keeping your data
              safe and secure.
            </p>

            <div className="tn-platforms">
              <div className="tn-plat">
                <div className="tn-plat-box ios">iOS</div>
                <span>iOS</span>
              </div>
              <div className="tn-plat">
                <div className="tn-plat-box">
                  <AndroidSvg />
                </div>
                <span>Android</span>
              </div>
              <div className="tn-plat">
                <div className="tn-plat-box">
                  <AppleSvg />
                </div>
                <span>MacOS</span>
              </div>
              <div className="tn-plat">
                <div className="tn-plat-box">
                  <WindowsSvg />
                </div>
                <span>Windows</span>
              </div>
              <div className="tn-plat">
                <div className="tn-plat-box">
                  <GlobeSvg />
                </div>
                <span>Web</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SignPad({ onChange }: { onChange: (d: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const on = useRef(false);
  const pos = (e: React.PointerEvent) => {
    const c = ref.current!,
      r = c.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * c.width) / r.width,
      ((e.clientY - r.top) * c.height) / r.height,
    ];
  };
  return (
    <>
      <canvas
        ref={ref}
        width={600}
        height={160}
        aria-label="Signature pad"
        style={{
          width: "100%",
          touchAction: "none",
          border: "2px solid #e2e2ea",
          borderRadius: 10,
          cursor: "crosshair",
        }}
        onPointerDown={(e) => {
          const c = ref.current!;
          c.setPointerCapture(e.pointerId);
          on.current = true;
          const x = c.getContext("2d")!,
            [px, py] = pos(e);
          x.lineWidth = 4;
          x.lineCap = "round";
          x.lineJoin = "round";
          x.strokeStyle = "#111";
          x.beginPath();
          x.moveTo(px, py);
          x.lineTo(px + 0.1, py);
          x.stroke();
        }}
        onPointerMove={(e) => {
          if (!on.current) return;
          const x = ref.current!.getContext("2d")!,
            [px, py] = pos(e);
          x.lineTo(px, py);
          x.stroke();
        }}
        onPointerUp={() => {
          on.current = false;
          onChange(ref.current!.toDataURL("image/png"));
        }}
      />
      <button
        type="button"
        className="btn"
        style={{ margin: "6px 0 10px", padding: "5px 12px", fontSize: 12 }}
        onClick={() => {
          ref.current!.getContext("2d")!.clearRect(0, 0, 600, 160);
          onChange("");
        }}
      >
        Clear signature
      </button>
    </>
  );
}

/* ==================== SVG ICONS ==================== */

function DriveSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7.71 3.5 1.15 15l3.43 6 6.55-11.5L7.71 3.5zm1.73 0 6.56 11.5h6.85L16.29 3.5H9.44zm6.27 12.5H2.86l-1.71 3h19.7l1.71-3h-6.85z" />
    </svg>
  );
}

function DropboxSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M6 2 0 6l6 4 6-4-6-4zm12 0-6 4 6 4 6-4-6-4zM0 14l6 4 6-4-6-4-6 4zm18-4-6 4 6 4 6-4-6-4zM6 19.5l6 4 6-4-6-4-6 4z" />
    </svg>
  );
}

function PlusSvg() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
      <path strokeLinecap="round" d="M12 5v14M5 12h14" />
    </svg>
  );
}

function ComputerSvg() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

function ArrowCircleRightSvg() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M10 8l4 4-4 4" />
    </svg>
  );
}

function ArrowLeftSvg() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}

function DownloadSvg() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

function LinkSvg() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function TrashSvg() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true">
      <path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" />
    </svg>
  );
}

function ShieldSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2 4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
    </svg>
  );
}

function LockSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2zm-6 7.73V18h2v-1.27a2 2 0 1 0-2 0zM10 9V7a2 2 0 0 1 4 0v2h-4z" />
    </svg>
  );
}

function PdfBadgeSvg() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 7V3.5L18.5 9H13z" />
    </svg>
  );
}

function AndroidSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="#8bc34a" aria-hidden="true">
      <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85a.637.637 0 0 0-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67a.643.643 0 0 0-.87-.2c-.28.18-.37.54-.22.83L6.4 9.48A10.81 10.81 0 0 0 1 18h22a10.81 10.81 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
    </svg>
  );
}

function AppleSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="#7d7d82" aria-hidden="true">
      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.115 1.85-1.01 2.96 1.07.08 2.16-.53 2.83-1.34z" />
    </svg>
  );
}

function WindowsSvg() {
  return (
    <svg width="32" height="32" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#f25022" d="M2 3h9.5v8.5H2z" />
      <path fill="#7fba00" d="M12.5 3H22v8.5h-9.5z" />
      <path fill="#00a4ef" d="M2 12.5h9.5V21H2z" />
      <path fill="#ffb900" d="M12.5 12.5H22V21h-9.5z" />
    </svg>
  );
}

function GlobeSvg() {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#6c6c75" strokeWidth="1.5" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <ellipse cx="12" cy="12" rx="4.5" ry="10" />
      <path d="M2 12h20M3.5 7.5h17M3.5 16.5h17" />
    </svg>
  );
}
