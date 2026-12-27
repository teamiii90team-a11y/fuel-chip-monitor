import { describe, expect, it } from "vitest";
import { compareSnapshots, duplicateChipNumbers, duplicateVehicleKeys } from "../src/lib/compare";

describe("plate-key snapshot comparison", () => {
  it("does not count the first appearance as a replacement", () => {
    const result = compareSnapshots(new Map(), [{vehicleKey:"أ ب 123",plate:"أ ب 123",chipNumber:"000987",rowNumber:2}]);
    expect(result[0].changeType).toBe("NEW_VEHICLE");
  });
  it("detects a chip replacement only for the same plate", () => {
    const prev = new Map([["أ ب 123",{chipNumber:"000987",present:true}]]);
    const result = compareSnapshots(prev,[{vehicleKey:"أ ب 123",plate:"أ ب 123",chipNumber:"000654",rowNumber:2}]);
    expect(result[0].changeType).toBe("CHIP_REPLACED");
    expect(result[0].previousChip).toBe("000987");
  });
  it("does not call a returning vehicle a replacement", () => {
    const prev = new Map([["أ ب 123",{chipNumber:"000987",present:false}]]);
    const result = compareSnapshots(prev,[{vehicleKey:"أ ب 123",plate:"أ ب 123",chipNumber:"000654",rowNumber:2}]);
    expect(result[0].changeType).toBe("RETURNED_VEHICLE");
  });
  it("finds duplicated plates for manual review", () => {
    const duplicates = duplicateVehicleKeys([
      {vehicleKey:"أ ب 123",plate:"أ ب 123",chipNumber:"777",rowNumber:2},
      {vehicleKey:"أ ب 123",plate:"أ ب 123",chipNumber:"778",rowNumber:3}
    ]);
    expect(duplicates.get("أ ب 123")).toEqual([2,3]);
  });
  it("finds a chip duplicated across vehicles", () => {
    const duplicates = duplicateChipNumbers([
      {vehicleKey:"plate-1",plate:"plate-1",chipNumber:"777",rowNumber:2},
      {vehicleKey:"plate-2",plate:"plate-2",chipNumber:"777",rowNumber:3}
    ]);
    expect(duplicates.get("777")).toEqual([2,3]);
  });
});
