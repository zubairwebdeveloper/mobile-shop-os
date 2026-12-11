// Har navigation par page halka sa fade-in hota hai (sirf opacity, taake sticky/fixed cheezein na hilein).
export default function StoreTemplate({ children }) {
  return <div className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-500">{children}</div>;
}
