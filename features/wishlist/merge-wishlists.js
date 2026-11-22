// Device wishlist aur server wishlist ka union (order: pehle server wale, phir naye local).
export function mergeWishlists(local, remote) {
  return [...new Set([...remote, ...local])].slice(0, 200);
}
