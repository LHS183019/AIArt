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
              <img className="cover-panel-img" src="/images/cover-relic-litho.jpg" alt="" decoding="async" />
            </div>
            <div className="cover-panel cover-panel-2" data-drift="-76">
              <img className="cover-panel-img" src="/images/cover-relic-litho.jpg" alt="" decoding="async" />
            </div>
            <div className="cover-panel cover-panel-3" data-drift="96">
              <img className="cover-panel-img" src="/images/cover-relic-litho.jpg" alt="" decoding="async" />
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
