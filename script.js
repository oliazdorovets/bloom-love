'use strict';

document.addEventListener('DOMContentLoaded', () => {

  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('navLinks');

  if (toggle && nav) {
    const setMenu = (open) => {
      nav.classList.toggle('open', open);
      toggle.classList.toggle('active', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    };

    toggle.addEventListener('click', () => {
      setMenu(!nav.classList.contains('open'));
    });

    nav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setMenu(false));
    });

    document.addEventListener('click', (e) => {
      if (!nav.classList.contains('open')) return;
      if (nav.contains(e.target) || toggle.contains(e.target)) return;
      setMenu(false);
    });
  }

  document.querySelectorAll('[data-scroll]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sel = btn.getAttribute('data-scroll');
      const target = document.querySelector(sel);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const orderBtn = document.getElementById('orderOnlineBtn');
  if (orderBtn) {
    orderBtn.addEventListener('click', () => {
      alert('Спасибо! Форма заказа — демо. Свяжитесь с нами по телефону +7 (989) 672-36-28.');
    });
  }

  const sections = document.querySelectorAll('main section');
  if ('IntersectionObserver' in window && sections.length) {
    sections.forEach(s => {
      s.style.opacity = '0';
      s.style.transform = 'translateY(30px)';
      s.style.transition = 'opacity .6s ease, transform .6s ease';
    });

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1 });

    sections.forEach(s => io.observe(s));
  }

  const navLinks = document.querySelectorAll('.nav-links a');
  const targets = [...navLinks]
    .map(a => document.querySelector(a.getAttribute('href')))
    .filter(Boolean);

  if ('IntersectionObserver' in window && targets.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = '#' + entry.target.id;
        navLinks.forEach(a => {
          a.style.color = a.getAttribute('href') === id ? '#604c3c' : '';
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });

    targets.forEach(t => spy.observe(t));
  }

  const votingGrid = document.getElementById('votingGrid');
  const suggestForm = document.getElementById('suggestForm');
  const suggestInput = document.getElementById('suggestInput');
  const moderationBlock = document.getElementById('moderationBlock');
  const moderationList = document.getElementById('moderationList');
  const moderationCount = document.getElementById('moderationCount');

  const showToast = (message, type = 'success') => {
    let container = document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast--show'));
    setTimeout(() => {
      toast.classList.remove('toast--show');
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  };

  const VOTING_KEY = 'bloomAgileVoting';

  const defaultIdeas = [
    { id: 1, text: 'Добавить в ассортимент синие розы', votes: 42, builtin: true },
    { id: 2, text: 'Сделать доставку за 30 минут по центру', votes: 89, builtin: true },
    { id: 3, text: 'Крафтовая деревянная упаковка для букетов', votes: 15, builtin: true }
  ];

  const getVotingState = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(VOTING_KEY));
      if (!raw || !Array.isArray(raw.ideas)) {
        return { ideas: defaultIdeas.map(i => ({ ...i })), votedId: null, pending: [] };
      }
      const ideas = raw.ideas.map((i, idx) => idx < 3 ? { ...i, builtin: true } : i);
      return { ideas, votedId: raw.votedId ?? null, pending: raw.pending || [] };
    } catch {
      return { ideas: defaultIdeas.map(i => ({ ...i })), votedId: null, pending: [] };
    }
  };

  const saveVotingState = (state) => {
    localStorage.setItem(VOTING_KEY, JSON.stringify(state));
  };

  const voting = {
    state: getVotingState(),

    suggest(text) {
      this.state.pending.push({ pid: 'P-' + Date.now().toString(36), text });
      saveVotingState(this.state);
      this.render();
      showToast('Идея отправлена на модерацию', 'success');
    },

    approve(pid) {
      const p = this.state.pending.find(x => x.pid === pid);
      if (!p) return;
      this.state.pending = this.state.pending.filter(x => x.pid !== pid);
      const newId = this.state.ideas.length > 0
        ? Math.max(...this.state.ideas.map(i => i.id)) + 1
        : 1;
      this.state.ideas.push({ id: newId, text: p.text, votes: 0 });
      saveVotingState(this.state);
      this.render();
      showToast('Идея одобрена и добавлена в голосование', 'success');
    },

    reject(pid) {
      this.state.pending = this.state.pending.filter(x => x.pid !== pid);
      saveVotingState(this.state);
      this.render();
      showToast('Идея отклонена', 'warn');
    },

    vote(id) {
      if (this.state.votedId !== null) {
        showToast('Вы уже проголосовали. Сначала отмените выбор.', 'warn');
        return;
      }
      const idea = this.state.ideas.find(i => i.id === id);
      if (!idea) return;
      idea.votes += 1;
      this.state.votedId = id;
      saveVotingState(this.state);
      this.render();
      showToast('Ваш голос учтён 👍', 'success');
    },

    resetVote() {
      if (this.state.votedId === null) return;
      const idea = this.state.ideas.find(i => i.id === this.state.votedId);
      if (idea && idea.votes > 0) idea.votes -= 1;
      this.state.votedId = null;
      saveVotingState(this.state);
      this.render();
      showToast('Голос отменён', 'warn');
    },

    deleteIdea(id) {
      const idea = this.state.ideas.find(i => i.id === id);
      if (!idea || idea.builtin) return;
      if (!confirm(`Удалить вариант «${idea.text}»?`)) return;
      if (this.state.votedId === id) this.state.votedId = null;
      this.state.ideas = this.state.ideas.filter(i => i.id !== id);
      saveVotingState(this.state);
      this.render();
      showToast('Вариант удалён', 'warn');
    },

    render() {
      if (!votingGrid) return;
      votingGrid.innerHTML = '';

      const { ideas, votedId, pending } = this.state;
      const hasVoted = votedId !== null;

      ideas.forEach(idea => {
        const card = document.createElement('div');
        card.className = 'vote-card';

        const delBtn = idea.builtin
          ? ''
          : `<button class="vote-card__del" data-del-id="${idea.id}" aria-label="Удалить вариант" title="Удалить">×</button>`;

        card.innerHTML = `
          ${delBtn}
          <h4>${idea.text}</h4>
          <div class="vote-actions">
            <button class="btn-vote" data-id="${idea.id}" ${hasVoted ? 'disabled' : ''}>
              Голосовать 👍
            </button>
            <span class="vote-count" ${hasVoted ? '' : 'style="visibility:hidden"'}>
              ${idea.votes} голосов
            </span>
          </div>
        `;

        votingGrid.appendChild(card);
      });

      let resetWrap = document.getElementById('voteResetWrap');
      if (!resetWrap) {
        resetWrap = document.createElement('div');
        resetWrap.id = 'voteResetWrap';
        resetWrap.className = 'vote-reset-wrap';
        resetWrap.innerHTML = `<button class="btn-vote btn-vote--reset" id="voteReset">Отменить выбор</button>`;
        votingGrid.parentElement.appendChild(resetWrap);
        resetWrap.querySelector('#voteReset').addEventListener('click', () => this.resetVote());
      }
      resetWrap.style.display = hasVoted ? 'flex' : 'none';

      document.querySelectorAll('.btn-vote[data-id]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = parseInt(e.target.dataset.id);
          this.vote(id);
        });
      });

      document.querySelectorAll('[data-del-id]').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const id = parseInt(e.target.dataset.delId);
          this.deleteIdea(id);
        });
      });

      if (moderationBlock && moderationList) {
        if (pending.length > 0) {
          moderationBlock.hidden = false;
          moderationCount.textContent = pending.length;
          moderationList.innerHTML = pending.map(p => `
            <div class="mod-item">
              <span class="mod-item__text">${p.text}</span>
              <div class="mod-item__actions">
                <button class="mod-btn mod-btn--ok" data-approve="${p.pid}">Одобрить</button>
                <button class="mod-btn mod-btn--no" data-reject="${p.pid}">Отклонить</button>
              </div>
            </div>
          `).join('');

          moderationList.querySelectorAll('[data-approve]').forEach(btn => {
            btn.addEventListener('click', (e) => this.approve(e.target.dataset.approve));
          });

          moderationList.querySelectorAll('[data-reject]').forEach(btn => {
            btn.addEventListener('click', (e) => this.reject(e.target.dataset.reject));
          });
        } else {
          moderationBlock.hidden = true;
        }
      }
    }
  };

  if (suggestForm) {
    suggestForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = suggestInput.value.trim();
      if (!text) return;
      voting.suggest(text);
      suggestInput.value = '';
    });
  }

  voting.render();
  
});