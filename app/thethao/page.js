export const metadata = { title: "Thể Thao | Daycon" };

export default function ChuDe1() {
  return (
    <main className="content content-topic">
      <div className="topic-grid">
        {[1, 2, 3, 4].map((n) => (
          <article className="topic-card" key={n}>
            <div className="card-image-wrap">
              <div className="image-placeholder"></div>
            </div>
            <div className="text-placeholder title-placeholder"></div>
            <div className="text-placeholder description-placeholder"></div>
          </article>
        ))}
      </div>
    </main>
  );
}