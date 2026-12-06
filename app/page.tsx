import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="home">
      <header className="site-header">
        <Link href="/" className="wordmark" aria-label="无界首页">无界<span>BOUNDLESS</span></Link>
        <span className="eyebrow">一场关于感知的实验</span>
      </header>
      <section className="hero" aria-labelledby="home-title">
        <div className="orbit-art" aria-hidden="true"><i /><i /><i /><b /></div>
        <p className="eyebrow hero-kicker">IMMERSIVE ART EXPERIENCE / 云端艺术现场</p>
        <h1 id="home-title">让边界消失。<br /><span>让感知发生。</span></h1>
        <p className="hero-description">离开熟悉的坐标，走进一片由光构成的旷野。<br />在靠近与探索之间，与艺术不期而遇。</p>
        <Link href="/exhibition" className="primary-link">进入展馆 <span aria-hidden="true">↗</span></Link>
        <p className="entry-note">自由探索 · 建议使用电脑与鼠标</p>
      </section>
      <footer className="home-footer"><span>没有墙的展览，没有预设的路径。</span><span className="eyebrow">ART BEYOND THE FRAME</span></footer>
    </main>
  );
}
