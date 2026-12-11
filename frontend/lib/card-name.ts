/** Name plate text size on the card, in % of card width: long names step down before they truncate. */
export function cardNameSize(name: string) {
  const length = name.trim().length;
  if (length <= 12) return 7.2;
  if (length <= 16) return 6;
  return 5.2;
}
