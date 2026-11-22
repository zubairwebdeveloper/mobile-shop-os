// Test barrel: tests ke liye ek jagah se exports.
export * from "@/lib/orders/build-order";
export * from "@/lib/utils/redirect";
export * from "@/lib/api/rate-limit";
export * from "@/features/cart/merge-carts";
export * from "@/lib/orders/order-view";
export { MOCK_PRODUCTS } from "@/data/mock/products";
export { MOCK_COUPONS } from "@/data/mock/coupons";
export { enrichProduct } from "@/services/catalog";
