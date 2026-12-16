import { describe, expect, it } from "vitest";
import { formatExportFilename, getSmartFilename } from "../src/utils/filenameHelper.js";

describe("filenameHelper", () => {
  it("sanitizes slashes, parentheses, and spaces into portal-safe underscores", () => {
    const name = getSmartFilename(
      { exam: "SSC (CGL/CHSL/MTS)", docType: "Photograph" },
      276,
      354,
      "jpg"
    );
    expect(name).toBe("SSC_Photo_276x354.jpg");
    expect(name).not.toMatch(/[\s()/]/);
  });

  it("formats export filenames with pixel dimensions and rounded KB size", () => {
    const out = formatExportFilename(
      { exam: "DSSSB", docType: "Postcard Photo (5×7 in)", format: "jpg" },
      142.4,
      480,
      672,
      "jpg"
    );
    expect(out).toBe("DSSSB_Postcard_Photo_480x672_142KB.jpg");
  });

  it("handles custom-size preset cleanly", () => {
    const customDefault = formatExportFilename(
      { id: "custom-size", customFilename: "custom-resized.jpg" },
      34.6,
      350,
      450,
      "jpg"
    );
    expect(customDefault).toBe("Custom_Resized_350x450_35KB.jpg");
  });
});
