import Link from "next/link";

// Ô chủ đề dùng chung.
// image: đường dẫn ảnh nền, vd "/images/da-bong.jpg" (file đặt trong public/images). Để "" là ô trống.
// href:  trang sẽ mở khi bấm vào ô. Không có href thì ô chưa dẫn đi đâu.
export default function TopicCard({ title, image, href }) {
  const content = (
    <>
      <div className="card-image-wrap">
        <div
          className="image-placeholder"
          style={image ? { backgroundImage: `url("${image}")` } : undefined}
        ></div>
      </div>
      {title ? (
        <h2 className="card-title">{title}</h2>
      ) : (
        <div className="text-placeholder title-placeholder"></div>
      )}
      <div className="text-placeholder description-placeholder">
       
      </div>
    </>
  );

  return href ? (
    <Link className="topic-card" href={href}>{content}</Link>
  ) : (
    <article className="topic-card">{content}</article>
  );
}
