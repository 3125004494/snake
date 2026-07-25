export const renderLayout = (root: HTMLElement): void => {
  root.innerHTML = `
    <main class="game-app">
      <section class="game-card" aria-label="贪吃蛇游戏">
        <header class="hud" data-testid="hud">
          <div class="brand-mark" aria-label="游蛇">
            <span class="brand-dot"></span>
            <span>游蛇</span>
          </div>
          <div class="stats" aria-live="polite">
            <div><span>分数</span><strong data-testid="score">0</strong></div>
            <div><span>最高</span><strong data-testid="high-score">0</strong></div>
            <div class="combo-stat"><span>连击</span><strong data-testid="combo">×1</strong></div>
          </div>
          <div class="hud-actions">
            <button class="icon-button" data-action="pause" aria-label="暂停游戏" title="暂停（P）">Ⅱ</button>
            <button class="icon-button" data-action="mute" data-testid="mute-button" aria-label="静音" title="静音">♫</button>
          </div>
        </header>

        <div class="playfield-shell" data-testid="playfield">
          <div id="game-canvas"></div>
          <div class="control-hint" data-testid="control-hint">滑动屏幕或使用方向键移动</div>

          <section class="overlay is-visible" data-overlay="title" data-testid="title-screen">
            <div class="overlay-card title-card">
              <span class="eyebrow">MINIMAL ARCADE</span>
              <h1>保持移动，<br />别让路径打结。</h1>
              <p>收集果实、叠加连击，在越来越快的网格中找到下一条路。</p>
              <button class="primary-button" data-action="start" data-testid="start-button">开始游戏</button>
              <small>方向键 / WASD · 滑动 · P 暂停</small>
            </div>
          </section>

          <section class="overlay" data-overlay="paused" data-testid="pause-screen">
            <div class="overlay-card compact-card">
              <span class="eyebrow">PAUSED</span>
              <h2>稍作停留</h2>
              <button class="primary-button" data-action="resume">继续游戏</button>
              <button class="text-button" data-action="title">返回标题</button>
            </div>
          </section>

          <section class="overlay" data-overlay="gameover" data-testid="gameover-screen">
            <div class="overlay-card compact-card">
              <span class="eyebrow">RUN COMPLETE</span>
              <h2>路径在这里结束</h2>
              <p class="final-score">本局得分 <strong data-testid="final-score">0</strong></p>
              <button class="primary-button" data-action="restart" data-testid="restart-button">再来一局</button>
              <button class="text-button" data-action="title">返回标题</button>
            </div>
          </section>
        </div>

        <nav class="mobile-controls" aria-label="移动控制">
          <button data-direction="up" aria-label="向上">↑</button>
          <button data-direction="left" aria-label="向左">←</button>
          <button data-direction="down" aria-label="向下">↓</button>
          <button data-direction="right" aria-label="向右">→</button>
        </nav>
      </section>
      <footer>普通果实提升连击 · 金色果实暂时减速 · 障碍随分数增加</footer>
    </main>
  `;
};
