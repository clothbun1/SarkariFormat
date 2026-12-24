/**
 * Minimalist 44x44px SVG wireframe silhouette showing proportional document
 * dimensions so applicants recognize photos, signatures, thumbs, and PDFs at a glance.
 */

function inferDocumentShapeKind(preset, kindOverride) {
  if (kindOverride) return kindOverride;
  const doc = `${preset?.docType || ""} ${preset?.id || ""} ${preset?.slug || ""}`.toLowerCase();
  if (doc.includes("thumb") || doc.includes("finger")) return "thumb";
  if (doc.includes("declaration") || doc.includes("pdf")) return "document";
  if (doc.includes("signature") || doc.includes("sign")) return "signature";
  return "photo";
}

export default function DocumentProportionThumb({
  preset = null,
  widthPx = null,
  heightPx = null,
  kind = null,
}) {
  const shapeKind = inferDocumentShapeKind(preset, kind);
  const w = Number(widthPx ?? preset?.widthPx) || (shapeKind === "signature" ? 300 : shapeKind === "document" ? 210 : 280);
  const h = Number(heightPx ?? preset?.heightPx) || (shapeKind === "signature" ? 120 : shapeKind === "document" ? 297 : 360);

  // Clamp proportional rectangle comfortably inside 36x36 within 44x44 viewBox
  const maxInner = 34;
  const minInner = 10;
  const ratio = w / h;
  let rectW = maxInner;
  let rectH = rectW / ratio;
  if (rectH > maxInner) {
    rectH = maxInner;
    rectW = rectH * ratio;
  }
  rectW = Math.max(minInner, Math.min(maxInner, rectW));
  rectH = Math.max(minInner, Math.min(maxInner, rectH));

  const x = (44 - rectW) / 2;
  const y = (44 - rectH) / 2;
  const cx = 22;
  const cy = 22;

  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x={x}
        y={y}
        width={rectW}
        height={rectH}
        rx="2.5"
        className="fill-indigo-50/70 stroke-indigo-400"
        strokeWidth="1.5"
      />

      {shapeKind === "photo" && (
        <g className="stroke-indigo-300" strokeWidth="1.25" strokeLinecap="round">
          <circle
            cx={cx}
            cy={y + rectH * 0.36}
            r={Math.min(rectW, rectH) * 0.19}
          />
          <path
            d={`M ${cx - rectW * 0.32} ${y + rectH * 0.86} C ${cx - rectW * 0.3} ${y + rectH * 0.64}, ${cx + rectW * 0.3} ${y + rectH * 0.64}, ${cx + rectW * 0.32} ${y + rectH * 0.86}`}
          />
        </g>
      )}

      {shapeKind === "signature" && (
        <g className="stroke-indigo-300" strokeWidth="1.25" strokeLinecap="round">
          <line
            x1={x + rectW * 0.14}
            y1={y + rectH * 0.72}
            x2={x + rectW * 0.86}
            y2={y + rectH * 0.72}
            strokeDasharray="1.5 1.5"
          />
          <path
            d={`M ${x + rectW * 0.16} ${y + rectH * 0.56} Q ${x + rectW * 0.32} ${y + rectH * 0.22}, ${x + rectW * 0.48} ${y + rectH * 0.52} T ${x + rectW * 0.84} ${y + rectH * 0.44}`}
          />
        </g>
      )}

      {shapeKind === "thumb" && (
        <g className="stroke-indigo-300" strokeWidth="1.25" strokeLinecap="round">
          <ellipse
            cx={cx}
            cy={cy}
            rx={Math.min(rectW, rectH) * 0.27}
            ry={Math.min(rectW, rectH) * 0.34}
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={Math.min(rectW, rectH) * 0.14}
            ry={Math.min(rectW, rectH) * 0.19}
          />
        </g>
      )}

      {shapeKind === "document" && (
        <g className="stroke-indigo-300" strokeWidth="1.25" strokeLinecap="round">
          <line
            x1={x + rectW * 0.2}
            y1={y + rectH * 0.32}
            x2={x + rectW * 0.8}
            y2={y + rectH * 0.32}
          />
          <line
            x1={x + rectW * 0.2}
            y1={y + rectH * 0.52}
            x2={x + rectW * 0.8}
            y2={y + rectH * 0.52}
          />
          <line
            x1={x + rectW * 0.2}
            y1={y + rectH * 0.72}
            x2={x + rectW * 0.62}
            y2={y + rectH * 0.72}
          />
        </g>
      )}
    </svg>
  );
}
