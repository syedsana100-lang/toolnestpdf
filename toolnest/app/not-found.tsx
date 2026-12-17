import Link from "next/link";
export default function NotFound() {
  return (
    <section className="w hero">
      <h1>Page not found</h1>
      <p className="lead">The page you are looking for does not exist.</p>
      <Link href="/" className="btn">Go home</Link>
    </section>
  );
}
