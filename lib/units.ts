/**
 * Unit definitions for conversions. Every category converts through one base unit.
 * Factors are exact where an exact definition exists (inch = 2.54 cm, lb = 0.45359237 kg, …).
 */

export interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

export interface UnitCategory {
  id: string;
  label: string;
  base: string;
  units: UnitDef[];
}

/** `factor` = how many base units are in one of this unit. */
function lin(id: string, label: string, symbol: string, factor: number): UnitDef {
  return { id, label, symbol, toBase: (v) => v * factor, fromBase: (v) => v / factor };
}

const length: UnitCategory = {
  id: "length", label: "Length", base: "m",
  units: [
    lin("km", "Kilometer", "km", 1000),
    lin("m", "Meter", "m", 1),
    lin("cm", "Centimeter", "cm", 0.01),
    lin("mm", "Millimeter", "mm", 0.001),
    lin("um", "Micrometer", "µm", 1e-6),
    lin("nm", "Nanometer", "nm", 1e-9),
    lin("mi", "Mile", "mi", 1609.344),
    lin("yd", "Yard", "yd", 0.9144),
    lin("ft", "Foot", "ft", 0.3048),
    lin("in", "Inch", "in", 0.0254),
    lin("nmi", "Nautical mile", "nmi", 1852),
    lin("furlong", "Furlong", "fur", 201.168),
    lin("chain", "Chain", "ch", 20.1168),
    lin("mil", "Mil (thou)", "mil", 0.0000254),
    lin("ly", "Light-year", "ly", 9.4607304725808e15),
    lin("au", "Astronomical unit", "au", 149597870700),
  ],
};

const area: UnitCategory = {
  id: "area", label: "Area", base: "m2",
  units: [
    lin("km2", "Square kilometer", "km²", 1e6),
    lin("ha", "Hectare", "ha", 1e4),
    lin("are", "Are", "a", 100),
    lin("m2", "Square meter", "m²", 1),
    lin("cm2", "Square centimeter", "cm²", 1e-4),
    lin("mm2", "Square millimeter", "mm²", 1e-6),
    lin("mi2", "Square mile", "mi²", 2589988.110336),
    lin("acre", "Acre", "ac", 4046.8564224),
    lin("yd2", "Square yard", "yd²", 0.83612736),
    lin("ft2", "Square foot", "ft²", 0.09290304),
    lin("in2", "Square inch", "in²", 0.00064516),
    lin("guntha", "Guntha (1/40 acre)", "guntha", 101.17141056),
    lin("cent", "Cent (1/100 acre)", "cent", 40.468564224),
    lin("kanal", "Kanal (1/8 acre)", "kanal", 505.8570528),
    lin("marla", "Marla (1/160 acre)", "marla", 25.29285264),
    lin("ground", "Ground (2,400 ft²)", "ground", 222.967296),
  ],
};

const volume: UnitCategory = {
  id: "volume", label: "Volume", base: "l",
  units: [
    lin("m3", "Cubic meter", "m³", 1000),
    lin("l", "Liter", "L", 1),
    lin("ml", "Milliliter", "mL", 0.001),
    lin("cm3", "Cubic centimeter", "cm³", 0.001),
    lin("galus", "Gallon (US)", "gal", 3.785411784),
    lin("galuk", "Gallon (UK)", "gal (UK)", 4.54609),
    lin("qtus", "Quart (US)", "qt", 0.946352946),
    lin("ptus", "Pint (US)", "pt", 0.473176473),
    lin("ptuk", "Pint (UK)", "pt (UK)", 0.56826125),
    lin("cupus", "Cup (US)", "cup", 0.2365882365),
    lin("flozus", "Fluid ounce (US)", "fl oz", 0.0295735295625),
    lin("flozuk", "Fluid ounce (UK)", "fl oz (UK)", 0.0284130625),
    lin("tbsp", "Tablespoon (US)", "tbsp", 0.01478676478125),
    lin("tsp", "Teaspoon (US)", "tsp", 0.00492892159375),
    lin("ft3", "Cubic foot", "ft³", 28.316846592),
    lin("in3", "Cubic inch", "in³", 0.016387064),
    lin("bbl", "Barrel (oil)", "bbl", 158.987294928),
  ],
};

const mass: UnitCategory = {
  id: "mass", label: "Weight / Mass", base: "kg",
  units: [
    lin("t", "Tonne (metric ton)", "t", 1000),
    lin("quintal", "Quintal", "q", 100),
    lin("kg", "Kilogram", "kg", 1),
    lin("g", "Gram", "g", 0.001),
    lin("mg", "Milligram", "mg", 1e-6),
    lin("ug", "Microgram", "µg", 1e-9),
    lin("lb", "Pound", "lb", 0.45359237),
    lin("oz", "Ounce", "oz", 0.028349523125),
    lin("st", "Stone", "st", 6.35029318),
    lin("tonus", "Short ton (US)", "ton (US)", 907.18474),
    lin("tonuk", "Long ton (UK)", "ton (UK)", 1016.0469088),
    lin("ct", "Carat", "ct", 0.0002),
    lin("tola", "Tola", "tola", 0.0116638038),
    lin("grain", "Grain", "gr", 0.00006479891),
  ],
};

const temperature: UnitCategory = {
  id: "temperature", label: "Temperature", base: "c",
  units: [
    { id: "c", label: "Celsius", symbol: "°C", toBase: (v) => v, fromBase: (v) => v },
    { id: "f", label: "Fahrenheit", symbol: "°F", toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
    { id: "k", label: "Kelvin", symbol: "K", toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
    { id: "r", label: "Rankine", symbol: "°R", toBase: (v) => ((v - 491.67) * 5) / 9, fromBase: (v) => ((v + 273.15) * 9) / 5 },
  ],
};

const speed: UnitCategory = {
  id: "speed", label: "Speed", base: "mps",
  units: [
    lin("mps", "Meter per second", "m/s", 1),
    lin("kmh", "Kilometer per hour", "km/h", 1 / 3.6),
    lin("mph", "Mile per hour", "mph", 0.44704),
    lin("kn", "Knot", "kn", 1852 / 3600),
    lin("fps", "Foot per second", "ft/s", 0.3048),
  ],
};

const time: UnitCategory = {
  id: "time", label: "Time", base: "s",
  units: [
    lin("ns", "Nanosecond", "ns", 1e-9),
    lin("us", "Microsecond", "µs", 1e-6),
    lin("ms", "Millisecond", "ms", 0.001),
    lin("s", "Second", "s", 1),
    lin("min", "Minute", "min", 60),
    lin("h", "Hour", "h", 3600),
    lin("d", "Day", "d", 86400),
    lin("wk", "Week", "wk", 604800),
    lin("mo", "Month (average)", "mo", 2629746),
    lin("yr", "Year (average)", "yr", 31556952),
    lin("decade", "Decade", "decade", 315569520),
    lin("century", "Century", "century", 3155695200),
  ],
};

const pressure: UnitCategory = {
  id: "pressure", label: "Pressure", base: "pa",
  units: [
    lin("pa", "Pascal", "Pa", 1),
    lin("kpa", "Kilopascal", "kPa", 1e3),
    lin("mpa", "Megapascal", "MPa", 1e6),
    lin("bar", "Bar", "bar", 1e5),
    lin("mbar", "Millibar", "mbar", 100),
    lin("atm", "Atmosphere", "atm", 101325),
    lin("psi", "Pound per square inch", "psi", 6894.757293168),
    lin("mmhg", "Millimeter of mercury", "mmHg", 133.322387415),
    lin("inhg", "Inch of mercury", "inHg", 3386.389),
    lin("torr", "Torr", "Torr", 101325 / 760),
  ],
};

const energy: UnitCategory = {
  id: "energy", label: "Energy", base: "j",
  units: [
    lin("j", "Joule", "J", 1),
    lin("kj", "Kilojoule", "kJ", 1e3),
    lin("mj", "Megajoule", "MJ", 1e6),
    lin("cal", "Calorie", "cal", 4.184),
    lin("kcal", "Kilocalorie", "kcal", 4184),
    lin("wh", "Watt-hour", "Wh", 3600),
    lin("kwh", "Kilowatt-hour", "kWh", 3.6e6),
    lin("ev", "Electronvolt", "eV", 1.602176634e-19),
    lin("btu", "British thermal unit", "BTU", 1055.05585262),
    lin("ftlb", "Foot-pound", "ft·lbf", 1.3558179483314004),
    lin("therm", "Therm (US)", "thm", 105480400),
  ],
};

const power: UnitCategory = {
  id: "power", label: "Power", base: "w",
  units: [
    lin("w", "Watt", "W", 1),
    lin("kw", "Kilowatt", "kW", 1e3),
    lin("mw", "Megawatt", "MW", 1e6),
    lin("hp", "Horsepower (mechanical)", "hp", 745.69987158227022),
    lin("ps", "Metric horsepower", "PS", 735.49875),
    lin("btuh", "BTU per hour", "BTU/h", 0.29307107017),
    lin("ftlbs", "Foot-pound per second", "ft·lbf/s", 1.3558179483314004),
  ],
};

const data: UnitCategory = {
  id: "data", label: "Digital storage", base: "B",
  units: [
    lin("bit", "Bit", "bit", 0.125),
    lin("B", "Byte", "B", 1),
    lin("KB", "Kilobyte", "KB", 1e3),
    lin("MB", "Megabyte", "MB", 1e6),
    lin("GB", "Gigabyte", "GB", 1e9),
    lin("TB", "Terabyte", "TB", 1e12),
    lin("PB", "Petabyte", "PB", 1e15),
    lin("KiB", "Kibibyte", "KiB", 1024),
    lin("MiB", "Mebibyte", "MiB", 1024 ** 2),
    lin("GiB", "Gibibyte", "GiB", 1024 ** 3),
    lin("TiB", "Tebibyte", "TiB", 1024 ** 4),
  ],
};

const angle: UnitCategory = {
  id: "angle", label: "Angle", base: "deg",
  units: [
    lin("deg", "Degree", "°", 1),
    lin("rad", "Radian", "rad", 180 / Math.PI),
    lin("grad", "Gradian", "grad", 0.9),
    lin("arcmin", "Arcminute", "′", 1 / 60),
    lin("arcsec", "Arcsecond", "″", 1 / 3600),
    lin("turn", "Turn", "turn", 360),
  ],
};

const frequency: UnitCategory = {
  id: "frequency", label: "Frequency", base: "hz",
  units: [
    lin("hz", "Hertz", "Hz", 1),
    lin("khz", "Kilohertz", "kHz", 1e3),
    lin("mhz", "Megahertz", "MHz", 1e6),
    lin("ghz", "Gigahertz", "GHz", 1e9),
    lin("rpm", "Revolutions per minute", "rpm", 1 / 60),
  ],
};

const force: UnitCategory = {
  id: "force", label: "Force", base: "n",
  units: [
    lin("n", "Newton", "N", 1),
    lin("kn", "Kilonewton", "kN", 1e3),
    lin("dyn", "Dyne", "dyn", 1e-5),
    lin("lbf", "Pound-force", "lbf", 4.4482216152605),
    lin("kgf", "Kilogram-force", "kgf", 9.80665),
  ],
};

const fuel: UnitCategory = {
  id: "fuel", label: "Fuel economy", base: "kmpl",
  units: [
    lin("kmpl", "Kilometers per liter", "km/L", 1),
    { id: "l100km", label: "Liters per 100 km", symbol: "L/100km", toBase: (v) => 100 / v, fromBase: (v) => 100 / v },
    lin("mpgus", "Miles per gallon (US)", "mpg (US)", 1.609344 / 3.785411784),
    lin("mpguk", "Miles per gallon (UK)", "mpg (UK)", 1.609344 / 4.54609),
  ],
};

export const UNIT_CATEGORIES: Record<string, UnitCategory> = {
  length, area, volume, mass, temperature, speed, time, pressure, energy, power, data, angle, frequency, force, fuel,
};

export function getUnit(category: string, unitId: string): UnitDef | undefined {
  return UNIT_CATEGORIES[category]?.units.find((u) => u.id === unitId);
}

/** Convert `value` between two units of the same category. Throws on unknown units. */
export function convertUnit(value: number, category: string, from: string, to: string): number {
  const a = getUnit(category, from);
  const b = getUnit(category, to);
  if (!a || !b) throw new Error(`Unknown unit ${from} or ${to} in ${category}`);
  return b.fromBase(a.toBase(value));
}

/** Options for a unit <Select>. */
export function unitOptions(category: string): { value: string; label: string }[] {
  return (UNIT_CATEGORIES[category]?.units ?? []).map((u) => ({ value: u.id, label: `${u.label} (${u.symbol})` }));
}
