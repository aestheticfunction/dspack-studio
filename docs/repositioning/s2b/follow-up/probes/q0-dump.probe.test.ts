import { it } from "vitest";
import { writeFileSync } from "node:fs";
import { hotelResultsV3, conversionReviewV2 } from "../test/candidates";
it("dump", () => {
  writeFileSync(process.env.OUT + "/hr3.json", JSON.stringify(hotelResultsV3(), null, 1));
  writeFileSync(process.env.OUT + "/cr2.json", JSON.stringify(conversionReviewV2(), null, 1));
});
