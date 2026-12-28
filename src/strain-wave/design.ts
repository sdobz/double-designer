// design.ts: pure
interface Gear {
  readonly teeth: number;
  readonly moduleMm: number;
  readonly pressureAngleDeg: number;
  readonly tipDiameterMm: number;
  readonly rootDiameterMm: number;
}

export interface Design {
  readonly flexspline: Gear & { readonly pitchToInnerWallMm: number };
  readonly circularSpline: Gear & { readonly outsideDiameterMm: number };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const BASE_FIELDS = ["teeth", "moduleMm", "pressureAngleDeg", "tipDiameterMm", "rootDiameterMm"] as const;
type BaseGear = Record<(typeof BASE_FIELDS)[number], number>;

function parseGear(key: string, raw: unknown, extra: readonly string[]): BaseGear & Record<string, number> {
  if (!isRecord(raw)) throw new Error(`${key} must be an object`);
  const values = {} as BaseGear & Record<string, number>;
  for (const field of [...BASE_FIELDS, ...extra]) {
    const value = raw[field];
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new Error(`${key}.${field} must be a positive number`);
    }
    values[field] = value;
  }
  if (!Number.isInteger(values.teeth) || values.teeth < 3) {
    throw new Error(`${key}.teeth must be a whole number of at least 3`);
  }
  return values;
}

function checkBaseCircle(key: string, gear: BaseGear): void {
  const a = (gear.pressureAngleDeg * Math.PI) / 180;
  const baseCircleMm = gear.teeth * gear.moduleMm * Math.cos(a);
  if (Math.min(gear.tipDiameterMm, gear.rootDiameterMm) < baseCircleMm) {
    throw new Error(`${key}: teeth must start outside the base circle`);
  }
}

export function parseDesign(json: unknown): Design {
  if (!isRecord(json)) throw new Error("design must be an object");
  if (json.version !== 1) throw new Error(`unsupported design version: ${String(json.version)}`);

  const flexspline = parseGear("flexspline", json.flexspline, ["pitchToInnerWallMm"]);
  const circ = parseGear("circularSpline", json.circularSpline, ["outsideDiameterMm"]);

  if (flexspline.tipDiameterMm <= flexspline.rootDiameterMm) {
    throw new Error("flexspline.tipDiameterMm must be larger than rootDiameterMm");
  }
  if (circ.rootDiameterMm <= circ.tipDiameterMm) {
    throw new Error("circularSpline.rootDiameterMm must be larger than tipDiameterMm");
  }
  if (circ.outsideDiameterMm <= circ.rootDiameterMm) {
    throw new Error("circularSpline.outsideDiameterMm must be larger than rootDiameterMm");
  }

  checkBaseCircle("flexspline", flexspline);
  checkBaseCircle("circularSpline", circ);

  const depthOfTeeth = (flexspline.teeth * flexspline.moduleMm - flexspline.rootDiameterMm) / 2;
  if (flexspline.pitchToInnerWallMm <= depthOfTeeth) {
    throw new Error("flexspline.pitchToInnerWallMm must be larger than the depth of the teeth");
  }
  const flexPitch = flexspline.teeth * flexspline.moduleMm;
  const circPitch = circ.teeth * circ.moduleMm;
  if (circPitch <= flexPitch || circPitch >= 1.5 * flexPitch) {
    throw new Error("circularSpline pitch diameter must be between 1 and 1.5 times the flexspline's");
  }

  return {
    flexspline: {
      teeth: flexspline.teeth,
      moduleMm: flexspline.moduleMm,
      pressureAngleDeg: flexspline.pressureAngleDeg,
      tipDiameterMm: flexspline.tipDiameterMm,
      rootDiameterMm: flexspline.rootDiameterMm,
      pitchToInnerWallMm: flexspline.pitchToInnerWallMm,
    },
    circularSpline: {
      teeth: circ.teeth,
      moduleMm: circ.moduleMm,
      pressureAngleDeg: circ.pressureAngleDeg,
      tipDiameterMm: circ.tipDiameterMm,
      rootDiameterMm: circ.rootDiameterMm,
      outsideDiameterMm: circ.outsideDiameterMm,
    },
  };
}
