import { hotelResultsV3, conversionReviewV2 } from "./b3/apps/authority/test/candidates";
const d: any = hotelResultsV3();
console.log(JSON.stringify(d, null, 1).slice(0, 9000));
console.log("=====CR");
console.log(JSON.stringify(conversionReviewV2(), null, 1).slice(0, 5000));
