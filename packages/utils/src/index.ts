export const isUuid = (value: string): boolean => {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
};

export const assertDefined = <T>(value: T | null | undefined, name: string): T => {
  if (value === undefined || value === null) {
    throw new Error(`${name} must be defined.`);
  }
  return value;
};
