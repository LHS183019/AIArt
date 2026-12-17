import { publicUrl } from '@/lib/publicUrl';
import Link from 'next/link';
import { exhibitionCopy } from '@/content/exhibition';
import './entrance.css';
import EntranceMotion from '@/components/ui/EntranceMotion';
import PromoVideo from '@/components/ui/PromoVideo';
import { exhibitionTeam } from '@/content/team';

export default function HomePage() {
  return (
    <EntranceMotion>
      <header className="entrance-header">
        <nav aria-label="展览导览"><a href="#trailer">宣传视频</a><a href="#units">三个单元</a><a href="#team">团队介绍</a></nav>
      </header>
      <section className="entrance-cover" aria-labelledby="home-title">
        <div className="cover-collage" aria-hidden="true">
          <div className="cover-aura" />
          <div className="cover-triptych">
            <div className="cover-panel cover-panel-1" data-drift="58">
              <img className="cover-panel-img" src={publicUrl('/images/cover-relic-litho.jpg')} alt="" decoding="async" />
            </div>
            <div className="cover-panel cover-panel-2" data-drift="-76">
              <img className="cover-panel-img" src={publicUrl('/images/cover-relic-litho.jpg')} alt="" decoding="async" />
            </div>
            <div className="cover-panel cover-panel-3" data-drift="96">
              <img className="cover-panel-img" src={publicUrl('/images/cover-relic-litho.jpg')} alt="" decoding="async" />
            </div>
          </div>
        </div>
        <h1 id="home-title" className="cover-title" aria-label={exhibitionCopy.name}><span className="cover-title-main" data-drift="8"><span className="title-quote">“</span><span>神秘</span><span className="title-quote">”</span></span><span className="cover-title-secondary" data-drift="8">与认知边界</span></h1>
        <div className="cover-action" data-reveal>
          <Link href="/exhibition" className="entrance-button" transitionTypes={['enter-gallery']}>进入展馆</Link>
        </div>
        <p className="cover-english" lang="en" data-reveal>{exhibitionCopy.englishName}</p>
      </section>
      <section className="entrance-film" id="trailer" aria-labelledby="trailer-title">
        <div className="film-player" data-reveal><PromoVideo /></div>
        <div className="film-caption" data-reveal><h2 id="trailer-title">宣传视频</h2><p>测试片</p></div>
      </section>
      <section className="entrance-chapters" id="units" aria-labelledby="units-title">
        <h2 id="units-title" className="sr-only">展览单元</h2>
        <article className="chapter chapter-observe" aria-labelledby="observe-title">
          <svg className="observe-starfield" viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" data-drift="-24">
            {/* Whisper-quiet diagonal celestial arc & fine stardust river (zero clutter around 01 / title / body copy) */}
            <g className="observe-bg-stars">
              <path d="M 110 520 Q 490 390 735 190 T 1150 56" fill="none" stroke="rgba(138, 174, 218, 0.14)" strokeWidth="0.8" strokeDasharray="2 9" />
              {/* Razor-fine astronomical cross-glints (only 3 subtle focal sparks along the river) */}
              <g stroke="rgba(220, 232, 248, 0.55)" strokeWidth="0.7" strokeLinecap="round">
                <path d="M 735 178 V 198 M 725 188 H 745" opacity="0.55" />
                <path d="M 248 424 V 438 M 241 431 H 255" opacity="0.45" />
                <path d="M 976 92 V 104 M 970 98 H 982" opacity="0.48" />
              </g>
              {/* Delicate stardust clustered naturally along the diagonal celestial river */}
              <g fill="rgba(214, 228, 246, 0.46)">
                <circle cx="152" cy="488" r="1.1" />
                <circle cx="212" cy="462" r="0.9" />
                <circle cx="296" cy="414" r="1.2" />
                <circle cx="386" cy="436" r="0.9" />
                <circle cx="468" cy="368" r="1.1" />
                <circle cx="546" cy="316" r="1.3" />
                <circle cx="598" cy="242" r="0.9" />
                <circle cx="648" cy="142" r="1.2" />
                <circle cx="712" cy="84" r="1.0" />
                <circle cx="818" cy="112" r="1.3" />
                <circle cx="886" cy="158" r="0.9" />
                <circle cx="942" cy="76" r="1.1" />
                <circle cx="1028" cy="128" r="1.2" />
                <circle cx="1096" cy="78" r="1.0" />
                <circle cx="516" cy="448" r="1.0" />
                <circle cx="332" cy="496" r="0.9" />
              </g>
            </g>
            {/* 3D Keplerian nested Dodecahedron-Icosahedron & diagonal star-river polyhedra */}
            <g className="observe-poly-layer" />
          </svg>
          <p className="chapter-index" aria-label="第一单元" data-reveal><span>01</span></p>
          <h3 id="observe-title" aria-label={exhibitionCopy.units[0].title} data-reveal data-drift="24">格物<br />致灵</h3>
          <div className="chapter-copy" data-reveal><p>{exhibitionCopy.units[0].description}</p></div>
        </article>
        <article className="chapter chapter-intervene" aria-labelledby="intervene-title">
          <p className="chapter-index" aria-label="第二单元" data-reveal><span>02</span></p>
          <h3 id="intervene-title" aria-label={exhibitionCopy.units[1].title} data-reveal><span data-drift="-58" data-axis="x">感而遂通</span><span data-drift="58" data-axis="x">至诚如神</span></h3>
          <div className="chapter-copy" data-reveal><p>{exhibitionCopy.units[1].description}</p></div>
        </article>
        <article className="chapter chapter-unravel" aria-labelledby="unravel-title" data-reveal="panel">
          <p className="chapter-index" aria-label="第三单元"><span>03</span></p>
          <h3 id="unravel-title" data-drift="-30" aria-label={exhibitionCopy.units[2].title} data-echo={exhibitionCopy.units[2].title}>{exhibitionCopy.units[2].title}</h3>
          <div className="chapter-copy"><p>{exhibitionCopy.units[2].description}</p></div>
        </article>
      </section>
      <section className="entrance-team" id="team" aria-labelledby="team-title">
        <div className="team-backdrop" aria-hidden="true">
          <svg className="team-constellation" viewBox="0 0 1600 1000" preserveAspectRatio="xMinYMid slice" data-drift="130">
            {/* Subtle poster astrolabe & alchemical eye echo centered on n3 (420, 585) */}
            <g transform="translate(420 585)" fill="none">
              <circle r="310" stroke="rgba(148, 182, 224, 0.13)" strokeWidth="0.9" strokeDasharray="3 10" />
              <circle r="218" stroke="rgba(234, 230, 223, 0.08)" strokeWidth="0.85" />
              <circle r="118" stroke="rgba(148, 182, 224, 0.16)" strokeWidth="0.8" />
              {/* Whisper-faint alchemical eye contour honoring the exhibition poster */}
              <path d="M -146,0 Q 0,-84 146,0 Q 0,84 -146,0 Z" stroke="rgba(234, 230, 223, 0.15)" strokeWidth="0.95" />
              <circle r="48" stroke="rgba(148, 182, 224, 0.24)" strokeWidth="0.9" />
              <circle r="32" stroke="rgba(234, 230, 223, 0.22)" strokeWidth="0.8" strokeDasharray="2 5" />
              <line x1="0" y1="-260" x2="0" y2="260" stroke="rgba(234, 230, 223, 0.07)" strokeWidth="0.75" />
            </g>

            {/* Exact 7.svg poster constellation geometry (n0..n8) */}
            <g stroke="rgba(146, 182, 228, 0.30)" strokeWidth="0.95" fill="none">
              <line x1="543" y1="271" x2="413" y2="388" />
              <line x1="413" y1="388" x2="258" y2="514" />
              <line x1="258" y1="514" x2="420" y2="585" />
              <line x1="420" y1="585" x2="527" y2="566" />
              <line x1="258" y1="514" x2="231" y2="639" />
              <line x1="231" y1="639" x2="380" y2="859" />
              <line x1="380" y1="859" x2="514" y2="806" />
              <line x1="514" y1="806" x2="626" y2="898" />
            </g>

            {/* Concentric poster star rings on primary nodes */}
            <g fill="none" stroke="rgba(148, 188, 236, 0.42)" strokeWidth="0.85">
              <circle cx="543" cy="271" r="11" />
              <circle cx="258" cy="514" r="12" />
              <circle cx="420" cy="585" r="14" />
              <circle cx="626" cy="898" r="10" />
            </g>

            {/* Crisp 4-point star flares & pinpoint breathing cores */}
            <g className="team-stars">
              <path className="team-flare" d="M 543 261 L 544.5 269.5 L 553 271 L 544.5 272.5 L 543 281 L 541.5 272.5 L 533 271 L 541.5 269.5 Z" />
              <path className="team-flare" d="M 258 503 L 259.6 512.4 L 269 514 L 259.6 515.6 L 258 525 L 256.4 515.6 L 247 514 L 256.4 512.4 Z" />
              <path className="team-flare" d="M 420 572 L 421.8 583.2 L 433 585 L 421.8 586.8 L 420 598 L 418.2 586.8 L 407 585 L 418.2 583.2 Z" />
              <path className="team-flare" d="M 380 851 L 381.2 857.8 L 388 859 L 381.2 860.2 L 380 867 L 378.8 860.2 L 372 859 L 378.8 857.8 Z" />
              <path className="team-flare" d="M 626 889 L 627.3 896.7 L 635 898 L 627.3 899.3 L 626 907 L 624.7 899.3 L 617 898 L 624.7 896.7 Z" />
              <circle className="team-star" cx="543" cy="271" r="2.8" />
              <circle className="team-star" cx="413" cy="388" r="2.4" />
              <circle className="team-star" cx="258" cy="514" r="3.0" />
              <circle className="team-star" cx="420" cy="585" r="3.4" />
              <circle className="team-star" cx="527" cy="566" r="2.3" />
              <circle className="team-star" cx="231" cy="639" r="2.3" />
              <circle className="team-star" cx="380" cy="859" r="2.6" />
              <circle className="team-star" cx="514" cy="806" r="2.2" />
              <circle className="team-star" cx="626" cy="898" r="2.6" />
            </g>
          </svg>
          <div className="team-birds-layer team-birds-far" data-drift="-85">
            <img className="team-birds-img" src={publicUrl('/images/team-birds-far.jpg')} alt="" decoding="async" />
          </div>
          <div className="team-birds-layer team-birds-near" data-drift="-175">
            <img className="team-birds-img" src={publicUrl('/images/team-birds-near.jpg')} alt="" decoding="async" />
          </div>
        </div>
        <div className="team-introduction" data-reveal>
          <h2 id="team-title">团队介绍</h2>
          <p>{exhibitionTeam.institution}<br /><span>「{exhibitionTeam.course}」课程组</span></p>
        </div>
        <ul className="team-members" aria-label="团队成员" data-reveal>
          {exhibitionTeam.members.map((member) => <li key={member.name}>
            <span className="member-name">{member.name}</span>
            <span className="member-detail">{member.leader && <span className="member-role">组长</span>}{member.cohort} · {member.school}</span>
          </li>)}
        </ul>
      </section>
      <footer className="entrance-footer"><a href="#entrance">回到入口</a></footer>
    </EntranceMotion>
  );
}
