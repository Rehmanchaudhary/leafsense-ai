import Link from "next/link";

export default function Nav() {
  return (
    <header className="nav">
      <Link href="/" className="brand"><span className="dot" /> Crop Health &amp; Robotic Scouting</Link>
      <nav>
        <Link href="/scan">Leaf Scan</Link>
        <Link href="/scout">Robotic Scout</Link>
        <Link href="/reports">Reports</Link>
        <Link href="/dashboard">Dashboard</Link>
      </nav>
      <Link href="/scan" className="btn small">Scan a leaf</Link>
    </header>
  );
}
