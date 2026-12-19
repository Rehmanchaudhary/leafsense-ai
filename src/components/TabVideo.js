export default function TabVideo({ src, poster, title }) {
  return (
    <figure style={{ margin: "0 auto 22px", maxWidth: 860 }}>
      <video src={src} poster={poster} controls playsInline preload="metadata"
        aria-label={title} style={{ width: "100%", borderRadius: 18, display: "block", background: "#0d2117" }} />
      <figcaption style={{ fontSize: 13, marginTop: 8, opacity: .75 }}>{title}</figcaption>
    </figure>
  );
}
