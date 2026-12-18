"use client";
/* Configurable product film. Set NEXT_PUBLIC_LEAFSENSE_VIDEO_URL to a real
 * video file/URL when ready; until then an honest poster placeholder shows
 * with no pretend player. */
const VIDEO_URL = process.env.NEXT_PUBLIC_LEAFSENSE_VIDEO_URL || "/video/leafsense-film.mp4";
const POSTER = process.env.NEXT_PUBLIC_LEAFSENSE_VIDEO_POSTER || "/video/poster.jpg";

export default function ProductShowcaseVideo({ urdu }) {
  return (
    <div className="lx-video">
      <div className="lx-video-head">
        <h2>{urdu ? "لیف سینس اے آئی کو عمل میں دیکھیں۔" : "See LeafSense AI in Action."}</h2>
        <p>{urdu
          ? "دیکھیں کہ اے آئی فصل تشخیص کسانوں کو پُراعتماد فیصلے کرنے میں کیسے مدد دیتی ہے۔"
          : "Discover how AI-powered crop diagnosis helps farmers make more confident decisions."}</p>
      </div>
      <div className="lx-video-frame">
        {VIDEO_URL ? (
          <video src={VIDEO_URL} poster={POSTER} controls playsInline preload="metadata"
            aria-label={urdu ? "لیف سینس پروڈکٹ ویڈیو" : "LeafSense AI product video"} />
        ) : (
          <div className="lx-video-placeholder" role="img" aria-label={urdu ? "پروڈکٹ ویڈیو جلد آ رہی ہے" : "Product video coming soon"}>
            <img src={POSTER} alt="" width="1600" height="900" loading="lazy" />
            <div>
              <strong>{urdu ? "پروڈکٹ ویڈیو جلد آ رہی ہے" : "Product video coming soon"}</strong>
              <span>{urdu
                ? "یہ جگہ سرکاری لیف سینس فلم کے لیے مخصوص ہے۔ کوئی جعلی ویڈیو شامل نہیں۔"
                : "Reserved for the official LeafSense film. No placeholder video is embedded."}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
