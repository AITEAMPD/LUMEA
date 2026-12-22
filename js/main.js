// [ ] 로 표시된 "확인 필요" 자리표시자를 숨기려면 주소 뒤에 ?slots=0 을 붙이거나
// 아래 값을 false 로 바꾸세요.
const SHOW_SLOTS = true;

const param = new URLSearchParams(location.search).get('slots');
const showSlots = param === null ? SHOW_SLOTS : param !== '0';
document.documentElement.classList.toggle('hide-optional', !showSlots);

// 결제 연동 전이므로 안내 문구만 표시합니다.
const buyButton = document.getElementById('buy-button');
buyButton.addEventListener('click', () => {
  document.getElementById('buy-status').textContent = '온라인 구매는 준비 중입니다.';
});

// 제품 영상: 화면에 보일 때만 무음으로 재생합니다. '동작 줄이기' 설정이면 자동 재생하지 않습니다.
const video = document.querySelector('.product-video');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let visible = false;
  let pausedByUser = false;
  video.addEventListener('pause', () => { if (visible) pausedByUser = true; });
  video.addEventListener('play', () => { pausedByUser = false; });
  new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= 0.4;
    if (!visible) video.pause();
    else if (!pausedByUser) video.play().catch(() => {});
  }, { threshold: [0, 0.4] }).observe(video);
}

// ---------- 스크롤 모션 (GSAP) ----------
// GSAP을 불러오지 못하면 애니메이션 없이 원래 페이지가 그대로 보입니다.
if (window.gsap && window.ScrollTrigger && window.ScrollSmoother) initMotion();

function initMotion() {
  gsap.registerPlugin(ScrollTrigger, ScrollSmoother);

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const root = document.documentElement;
  const header = $('.site-header');
  const topbar = $('.topbar');
  const mobilebar = $('.mobilebar');
  const mm = gsap.matchMedia();

  // 1) 부드러운 스크롤: 마우스·트랙패드 환경에서만. 터치 기기는 기본 스크롤을 유지합니다.
  mm.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
    const measure = () => {
      root.style.setProperty('--topbar-h', `${topbar.offsetHeight}px`);
      root.style.setProperty('--header-h', `${header.offsetHeight}px`);
      root.style.setProperty('--bar-h', `${mobilebar.offsetHeight}px`);
    };
    root.classList.add('smooth');
    measure();
    ScrollTrigger.addEventListener('refreshInit', measure);

    const smoother = ScrollSmoother.create({
      wrapper: '#smooth-wrapper',
      content: '#smooth-content',
      smooth: 1.1,
      // 메뉴 이동으로 포커스를 준 섹션은 아래 goTo가 위치를 정하므로 자동 스크롤을 끕니다.
      onFocusIn: (_, e) => !e.target.hasAttribute('data-jump'),
    });

    // 상단 띠는 원래처럼 스크롤에 밀려 올라가고, 헤더만 남습니다.
    gsap.to([topbar, header], {
      y: () => -topbar.offsetHeight,
      ease: 'none',
      scrollTrigger: { start: 0, end: () => topbar.offsetHeight, scrub: true, invalidateOnRefresh: true },
    });

    // 페이지 안 이동 링크
    const goTo = (hash, animate) => {
      const target = hash === '#top' ? 0 : $(hash);
      if (target === null) return;
      smoother.scrollTo(target, animate, `top ${header.offsetHeight}px`);
      if (target) {
        target.setAttribute('tabindex', '-1');
        target.setAttribute('data-jump', '');
        target.focus({ preventScroll: true });
      }
    };
    const onClick = (e) => {
      const link = e.target.closest('a[href^="#"]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      history.pushState(null, '', link.hash);
      goTo(link.hash, true);
    };
    document.addEventListener('click', onClick);
    if (location.hash) requestAnimationFrame(() => goTo(location.hash, false));

    return () => {
      document.removeEventListener('click', onClick);
      ScrollTrigger.removeEventListener('refreshInit', measure);
      root.classList.remove('smooth');
    };
  });

  // 2) 등장 애니메이션과 패럴랙스
  mm.add({
    motion: '(prefers-reduced-motion: no-preference)',
    wide: '(min-width: 744px)',
  }, ({ conditions }) => {
    if (!conditions.motion) return;

    // 화면에 들어오는 순서대로 한 번만 나타납니다.
    const reveal = (targets, from = { y: 28 }, stagger = 0.09) => {
      const els = typeof targets === 'string' ? $$(targets) : targets;
      if (!els.length) return;
      gsap.set(els, { opacity: 0, ...from });
      ScrollTrigger.batch(els, {
        start: 'top 90%',
        once: true,
        onEnter: (batch) => gsap.to(batch, {
          opacity: 1, x: 0, y: 0, scale: 1,
          duration: 0.8, ease: 'power2.out', stagger, overwrite: 'auto',
        }),
      });
    };

    // 첫 화면
    gsap.from('.herocopy > *', { opacity: 0, y: 24, duration: 0.9, ease: 'power2.out', stagger: 0.12, delay: 0.1 });
    reveal('main > div > .four > div', { y: 16 });

    reveal('main h2');
    reveal('.product-video', { y: 40 });
    reveal('h2 + p', { y: 20 });
    reveal('.six > a', { y: 24, scale: 0.9 }, 0.07);
    reveal('#ingredients article', { y: 40 }, 0.12);
    reveal('#worry .four > div', { y: 32 }, 0.12);
    reveal('#barrier figure > div', { y: -14 }, 0.15);
    reveal('#barrier h3, #barrier .two > div > p, #barrier .two > div > div > div', { x: 20 }, 0.07);
    reveal('#howto li', { x: -20 }, 0.1);
    reveal('#safety li', { y: 12 });
    reveal('#faq details', { y: 16 }, 0.06);
    reveal('#buy .banner > div:last-child > :not(h2):not(#buy-status)', { y: 18 });
    reveal('main + div .four > div', { y: 16 });

    // 루틴에서 세럼 단계 강조
    gsap.from('#howto li:nth-child(3) > span:first-child', {
      scale: 0.4, duration: 0.6, ease: 'back.out(2.5)',
      scrollTrigger: { trigger: '#howto ol', start: 'top 75%', once: true },
    });

    // 스크롤에 따라 움직이는 패럴랙스
    const drift = (targets, from, to, trigger, start = 'top bottom', end = 'bottom top') => {
      gsap.fromTo(targets, from, {
        ...to, ease: 'none',
        scrollTrigger: { trigger, start, end, scrub: true, invalidateOnRefresh: true },
      });
    };

    // 사진: 틀은 그대로 두고 안쪽 이미지만 천천히 이동
    ['#texture .two > div:first-child', '#howto .two > div:last-child', '#buy .banner > div:first-child']
      .forEach((frame) => drift(`${frame} img`, { scale: 1.12, yPercent: -5 }, { yPercent: 5 }, frame));

    if (conditions.wide) {
      const hero = $('.hero');
      drift('.heroimg', { y: 0 }, { y: () => hero.offsetHeight * 0.18 }, hero, 0, 'bottom top');
      drift('.herocopy', { y: 0 }, { y: -48 }, hero, 0, 'bottom top');

      // 오브젝트: 서로 다른 속도로 움직여 깊이감 표현
      drift('#ingredients article:nth-child(even)', { yPercent: 5 }, { yPercent: -5 }, '#ingredients .four');
      drift('#worry .four > div:nth-child(odd)', { yPercent: 8 }, { yPercent: -8 }, '#worry .four');
      drift('#barrier figure', { y: 28 }, { y: -28 }, '#barrier .two');
      drift('#reviews', { y: 24 }, { y: -24 }, '#safety .two');
    }
  });

  // 3) 진행 막대와 현재 메뉴 표시 (움직임 설정과 무관하게 동작)
  const bar = document.createElement('span');
  bar.className = 'progress';
  bar.setAttribute('aria-hidden', 'true');
  header.append(bar);
  gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

  const links = $$('.nav a');
  const setCurrent = (hash) => links.forEach((a) => a.setAttribute('aria-current', String(a.hash === hash)));
  setCurrent('#top');
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: () => {
    // 화면 40% 지점을 지난 섹션 중 문서상 가장 아래에 있는 메뉴를 표시
    let current = '#top';
    let best = -Infinity;
    links.forEach((a) => {
      if (a.hash === '#top') return;
      const top = $(a.hash).getBoundingClientRect().top;
      if (top < innerHeight * 0.4 && top > best) { best = top; current = a.hash; }
    });
    setCurrent(current);
  } });

  // FAQ를 여닫거나 이미지·글꼴이 로드되면 위치를 다시 계산
  $$('details').forEach((d) => d.addEventListener('toggle', () => ScrollTrigger.refresh()));
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}
