import { useState } from "react";

const KNOWN_EXAM_CODES = [
  [/india\s*post|gds/i, "GDS"],
  [/agniveer\s*vayu|\biaf\b/i, "IAF"],
  [/agniveer|indian\s*army/i, "ARMY"],
  [/bihar\s*police|csbc|bpssc/i, "CSBC"],
  [/up\s*police|upprpb/i, "UPP"],
  [/delhi\s*police/i, "DP"],
  [/bihar\s*stet|bseb/i, "STET"],
  [/indian\s*forest\s*service|\bifs\b/i, "IFS"],
  [/mp\s*state\s*forest|\bsfs\b/i, "SFS"],
  [/up\s*judicial|pcs-j/i, "PCS-J"],
  [/rajasthan\s*cet|rsmssb/i, "RCET"],
  [/custom/i, "CUSTOM"],
];

export function extractExamCode(preset, explicitCode) {
  if (explicitCode) return String(explicitCode).toUpperCase();
  const source = String(preset?.exam || preset?.name || preset?.title || "").trim();
  if (!source) return "EXAM";

  for (const [pattern, code] of KNOWN_EXAM_CODES) {
    if (pattern.test(source)) return code;
  }

  const tokens = source.match(/\b[A-Z][A-Z0-9]{1,5}\b/g) || [];
  const filtered = tokens.filter((t) => !["UG", "PG", "VIA"].includes(t));
  if (filtered.length > 0) return filtered[0];

  return source.split(/[\s(/]+/)[0].slice(0, 6).toUpperCase();
}

export function extractDocumentPill(preset, explicitDocLabel) {
  if (explicitDocLabel) return explicitDocLabel;
  const raw = `${preset?.docType || ""} ${preset?.id || ""} ${preset?.slug || ""}`.toLowerCase();
  if (raw.includes("pdf") || raw.includes("aadhaar") || raw.includes("unlocker")) {
    return "PDF";
  }
  if (raw.includes("thumb") || raw.includes("finger")) {
    return "Thumb";
  }
  if (raw.includes("signature") || raw.includes("sign") || raw.includes("declaration")) {
    return "Signature";
  }
  return "Photo";
}

export default function ExamMonogramBadge({
  preset = null,
  examCode = "",
  docLabel = "",
  customLogoUrl = "",
}) {
  const [imgError, setImgError] = useState(false);
  const code = extractExamCode(preset, examCode);
  const docPill = extractDocumentPill(preset, docLabel);
  const showLogo = Boolean(customLogoUrl && !imgError);

  return (
    <div className="inline-flex items-center gap-2">
      <div className="inline-flex h-9 min-w-[44px] items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 font-mono text-xs font-bold tracking-tight text-indigo-700">
        {showLogo ? (
          <img
            src={customLogoUrl}
            alt={`${code} badge`}
            onError={() => setImgError(true)}
            className="h-5 w-auto max-w-[40px] object-contain"
          />
        ) : (
          <span>{code}</span>
        )}
      </div>

      <span className="rounded border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-600">
        {docPill}
      </span>
    </div>
  );
}
