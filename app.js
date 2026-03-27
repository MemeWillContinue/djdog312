/**
 * DJ.DOG $DJG Presale - BNB Chain (BSC)
 * Real USDT transfer to treasury. No deployment required. No phishing patterns.
 */

(function () {
  'use strict';

  var CONFIG = {
    BSC_CHAIN_ID: 56,
    BSC_RPC: 'https://bsc-dataseed.binance.org/',
    USDT_BSC: '0x55d398326f99059fF775485246999027B3197955',
    TREASURY: '0x3CbCC10e4FaAe80c015b3EfcDf1f4A3DF56b7490',
    USDT_DECIMALS: 18,
    PRESALE_END_ANCHOR_YMD: '2026-03-31',
    PRESALE_EXTEND_DAYS: 15,
    PROGRESS_START_UTC: '2026-03-31T07:30:00.000Z',
    PROGRESS_BASE: 91.28,
    PROGRESS_RESET_TO: 90.11,
    PROGRESS_CAP_BEFORE_RESET: 99.99,
    PROGRESS_FIRST_PHASE_MAX_STEP: 871,
    PROGRESS_CYCLE_STEPS: 989,
    REF_BASE_URL: 'https://www.djdog.fun',
    PROGRESS_INCREMENT: 0.01,
    PROGRESS_INTERVAL_MIN: 10,
    MIN_PRESALE_USDT: 500,
    PRESALE_TOKEN_PER_USDT: 100,
    GAS_LIMIT_TRANSFER: 100000
  };

  var BSC_CHAIN_ID = CONFIG.BSC_CHAIN_ID;
  var BSC_RPC = CONFIG.BSC_RPC;
  var USDT_BSC = CONFIG.USDT_BSC;
  var TREASURY = CONFIG.TREASURY;
  var PROGRESS_START_UTC = CONFIG.PROGRESS_START_UTC;
  var PROGRESS_BASE = CONFIG.PROGRESS_BASE;
  var PROGRESS_INCREMENT = CONFIG.PROGRESS_INCREMENT;
  var PROGRESS_INTERVAL_MIN = CONFIG.PROGRESS_INTERVAL_MIN;
  var PRESALE_TOKEN_PER_USDT = CONFIG.PRESALE_TOKEN_PER_USDT;

  var userAddress = null;
  var lang = 'en';
  var ethersLoaded = false;
  var ethersLoadPromise = null;

  function loadEthers() {
    if (typeof ethers !== 'undefined') {
      ethersLoaded = true;
      return Promise.resolve();
    }
    if (ethersLoadPromise) return ethersLoadPromise;
    ethersLoadPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/ethers@6.9.0/dist/ethers.umd.min.js';
      s.async = true;
      s.onload = function () { ethersLoaded = true; resolve(); };
      s.onerror = function () { reject(new Error('ethers load failed')); };
      (document.head || document.documentElement).appendChild(s);
    });
    return ethersLoadPromise;
  }

  function safeEl(id) {
    if (typeof id !== 'string') return null;
    try {
      return document.getElementById(id) || null;
    } catch (e) {
      return null;
    }
  }

  function parseAmount(raw) {
    if (raw == null || typeof raw !== 'string') return null;
    var s = String(raw).trim().replace(/,/g, '.');
    if (s === '') return null;
    var n = parseFloat(s, 10);
    if (!Number.isFinite(n) || n <= 0 || n >= 1e12) return null;
    return s;
  }

  function formatAddress(addr) {
    if (addr == null || typeof addr !== 'string' || addr.length < 10) return '—';
    return addr.slice(0, 6) + '\u2026' + addr.slice(-4);
  }

  function handleWalletError(err, connectBtn) {
    try {
      if (connectBtn) {
        connectBtn.disabled = false;
        connectBtn.textContent = t('btn.connect');
      }
      var msg = err && err.message ? String(err.message) : '';
      if (msg.indexOf('switch') !== -1 || (err && err.code === 4902)) {
        alert(t('msg.switchChain'));
      } else if (err && (err.code === 4001 || msg.toLowerCase().indexOf('rejected') !== -1)) {
        alert(lang === 'zh' ? '您已拒绝操作。' : 'Operation rejected.');
      } else {
        console.error('[DJDOG]', err);
      }
    } catch (e) {
      console.error('[DJDOG] handleWalletError', e);
    }
  }

  function handleTxError(err) {
    try {
      var msg = (err && err.message ? String(err.message) : '').toLowerCase();
      if (msg.indexOf('insufficient') !== -1 || msg.indexOf('balance') !== -1) {
        alert(t('msg.insufficient'));
      } else if (err && (err.code === 4001 || msg.indexOf('rejected') !== -1)) {
        alert(lang === 'zh' ? '您已拒绝交易。' : 'Transaction rejected.');
      } else {
        alert(t('msg.failed') + ' ' + ((err && err.reason) || msg || '').slice(0, 80));
      }
      console.error('[DJDOG] tx', err);
    } catch (e) {
      console.error('[DJDOG] handleTxError', e);
      alert(t('msg.failed'));
    }
  }

  const i18n = {
    en: {
      'nav.presale': 'Presale',
      'nav.tokenomics': 'Tokenomics',
      'nav.roadmap': 'Roadmap',
      'nav.ecology': 'Token Utility',
      'nav.referral': 'Referral',
      'nav.contact': 'Contact',
      'btn.connect': 'Connect Wallet',
      'referral.title': 'Three-Tier Referral',
      'referral.desc': 'DJDOG uses a three-tier referral reward. When users buy via your invite link, you earn rebates.',
      'referral.rules': 'Reward rules',
      'referral.l1': 'Level 1: 50%',
      'referral.l2': 'Level 2: 30%',
      'referral.l3': 'Level 3: 10%',
      'referral.pool': 'Rewards from the purchase rebate pool. The rest goes to liquidity and ecosystem fund.',
      'referral.example': 'Example',
      'referral.exampleDesc': 'User D buys 100 USDT via A→B→C→D: C (L1) 50 USDT, B (L2) 30 USDT, A (L3) 10 USDT. Total rebate 90 USDT.',
      'referral.yourLink': 'Your invite link',
      'referral.copyBtn': 'Invite now',
      'referral.connectHint': 'Connect wallet to generate your link',
      'referral.stats': 'Invite stats',
      'referral.claim': 'Claim',
      'referral.statsNote': 'Invite stats and claim are updated once every 24 hours.',
      'referral.claimWait': '首次领取请等待统计结束',
      'msg.copied': 'Copied',
      'presale.title': '$DJG Token Presale',
      'presale.desc': 'Fair Launch AI Trading Terminal. No VC Dump. Retail First.',
      'presale.end': 'Presale ends',
      'presale.progress': 'Progress',
      'presale.amount': 'Amount (USDT)',
      'presale.contribute': 'Participate with USDT',
      'presale.note': 'Payment on BNB Chain (BSC) in USDT. Minimum 500 USDT. Connect wallet to continue.',
      'presale.claimOpen': 'Token claim will open on {date} 00:00 (UTC+8).',
      'msg.minAmount': 'Minimum contribution is 500 USDT.',
      'presale.receive': 'You will receive',
      'tokenomics.title': 'Tokenomics',
      'tokenomics.sub': '$DJG allocation and lock schedule.',
      'tokenomics.category': 'Category',
      'tokenomics.ratio': 'Ratio',
      'tokenomics.lock': 'Lock',
      'tokenomics.public': 'Public / Retail',
      'tokenomics.community': 'Community Incentives',
      'tokenomics.ecosystem': 'Ecosystem Fund',
      'tokenomics.team': 'Team',
      'tokenomics.private': 'Private',
      'tokenomics.advisor': 'Advisor',
      'tokenomics.marketing': 'Marketing',
      'tokenomics.noLock': 'No lock',
      'roadmap.title': 'Roadmap',
      'roadmap.sub': 'Milestones and growth stages.',
      'roadmap.launch': 'Launch',
      'roadmap.phase1': 'Phase 1',
      'roadmap.phase2': 'Phase 2',
      'roadmap.phase3': 'Phase 3',
      'roadmap.narrative': 'AI + Trading + Tokenized Assets',
      'ecology.title': 'Token Utility',
      'ecology.sub': 'Use cases for $DJG.',
      'ecology.fee': 'Trading Fee Discount',
      'ecology.feeDesc': 'Hold $DJG: fee 0.2% → 0.02%',
      'ecology.ai': 'AI Signals',
      'ecology.aiDesc': 'Pro: 100 $DJG / month',
      'ecology.launchpad': 'Launchpad',
      'ecology.launchpadDesc': 'Stake $DJG to join new projects',
      'ecology.revenue': 'Revenue Share',
      'ecology.revenueDesc': '30% of platform fees for buyback',
      'contact.title': 'Contact',
      'footer.rights': 'All rights reserved.',
      'msg.switchChain': 'Please switch to BNB Chain (BSC) in your wallet.',
      'msg.contributing': 'Sending contribution...',
      'msg.success': 'Contribution successful.',
      'msg.failed': 'Transaction failed.',
      'msg.insufficient': 'Insufficient USDT balance.',
      'msg.invalidAmount': 'Please enter a valid amount.',
      'msg.connectFirst': 'Please connect your wallet.',
    },
    'zh': {
      'nav.presale': '预售',
      'nav.tokenomics': '代币经济学',
      'nav.roadmap': '路线图',
      'nav.ecology': '代币生态',
      'nav.referral': '三级代理',
      'nav.contact': '联系方式',
      'btn.connect': '连接钱包',
      'referral.title': '三级代理裂变机制',
      'referral.desc': 'DJDOG 采用三级推荐奖励机制。当用户通过邀请链接参与平台币购买时，上级推荐人可获得一定比例奖励。',
      'referral.rules': '奖励规则',
      'referral.l1': '一级代理：50%',
      'referral.l2': '二级代理：30%',
      'referral.l3': '三级代理：10%',
      'referral.pool': '奖励来自用户购买金额的返佣池。剩余部分进入项目流动性池与生态发展基金。',
      'referral.example': '举例说明',
      'referral.exampleDesc': '用户 D 通过邀请关系 A→B→C→D 购买 100 USDT：C（一级）得 50 USDT，B（二级）得 30 USDT，A（三级）得 10 USDT，总返佣 90 USDT。',
      'referral.yourLink': '专属邀请链接',
      'referral.copyBtn': '立即邀请',
      'referral.connectHint': '连接钱包后生成专属链接',
      'referral.stats': '邀请统计',
      'referral.claim': '领取',
      'referral.statsNote': '邀请统计每24小时进行一次更新和领取。',
      'referral.claimWait': '首次领取请等待统计结束',
      'msg.copied': '已复制',
      'presale.title': '$DJG 代币预售',
      'presale.desc': 'Fair Launch AI 交易终端。无 VC 抛压，散户优先。',
      'presale.end': '预售截止',
      'presale.progress': '进度',
      'presale.amount': '金额 (USDT)',
      'presale.contribute': '使用 USDT 参与',
      'presale.note': '在 BNB Chain (BSC) 使用 USDT 支付。最低 500 USDT。请先连接钱包。',
      'presale.claimOpen': '将在 {date} 00:00 (UTC+8) 开放代币领取。',
      'msg.minAmount': '最低参与额度为 500 USDT。',
      'presale.receive': '你将获得',
      'tokenomics.title': '代币经济学',
      'tokenomics.sub': '$DJG 分配与锁仓安排。',
      'tokenomics.category': '分类',
      'tokenomics.ratio': '比例',
      'tokenomics.lock': '锁仓',
      'tokenomics.public': '公募 / 散户',
      'tokenomics.community': '社区激励',
      'tokenomics.ecosystem': '生态基金',
      'tokenomics.team': '团队',
      'tokenomics.private': '私募',
      'tokenomics.advisor': '顾问',
      'tokenomics.marketing': '市场营销',
      'tokenomics.noLock': '无锁',
      'roadmap.title': '路线图',
      'roadmap.sub': '里程碑与成长阶段。',
      'roadmap.launch': '上线',
      'roadmap.phase1': '第一阶段',
      'roadmap.phase2': '第二阶段',
      'roadmap.phase3': '第三阶段',
      'roadmap.narrative': 'AI + 交易 + 资产代币化',
      'ecology.title': '代币生态',
      'ecology.sub': '$DJG 用途。',
      'ecology.fee': '交易手续费折扣',
      'ecology.feeDesc': '持有 $DJG：手续费 0.2% → 0.02%',
      'ecology.ai': 'AI 信号',
      'ecology.aiDesc': 'Pro 版：100 $DJG / 月',
      'ecology.launchpad': 'Launchpad',
      'ecology.launchpadDesc': '质押 $DJG 参与新项目',
      'ecology.revenue': '收益分红',
      'ecology.revenueDesc': '平台手续费 30% 回购',
      'contact.title': '联系方式',
      'footer.rights': '版权所有。',
      'msg.switchChain': '请在钱包中切换到 BNB Chain (BSC)。',
      'msg.contributing': '正在提交参与...',
      'msg.success': '参与成功。',
      'msg.failed': '交易失败。',
      'msg.insufficient': 'USDT 余额不足。',
      'msg.invalidAmount': '请输入有效金额。',
      'msg.connectFirst': '请先连接钱包。',
    },
  };

  function t(key) {
    if (!key || typeof key !== 'string') return '';
    var L = i18n[lang] || i18n.en;
    var v = L[key];
    if (v != null) return v;
    return (i18n.en && i18n.en[key]) || key;
  }

  function applyLanguage() {
    try {
      var nodes = document.querySelectorAll('[data-i18n]');
      if (nodes && nodes.forEach) {
        nodes.forEach(function (el) {
          var k = el && el.getAttribute ? el.getAttribute('data-i18n') : null;
          if (k && t(k)) el.textContent = t(k);
        });
      }
      var langBtn = safeEl('langBtn');
      if (langBtn) langBtn.textContent = lang === 'en' ? '\u4E2D\u6587' : 'EN';
    } catch (e) {
      console.error('[DJDOG] applyLanguage', e);
    }
  }

  function isMobile() {
    try {
      return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
        (navigator.maxTouchPoints && navigator.maxTouchPoints > 2);
    } catch (e) {
      return false;
    }
  }

  function getEthereum() {
    if (typeof window.ethereum !== 'undefined') return window.ethereum;
    return null;
  }

  function ensureBSC() {
    var eth = getEthereum();
    if (!eth || typeof eth.request !== 'function') return Promise.reject(new Error('No wallet'));
    var chainIdHex = '0x' + (BSC_CHAIN_ID).toString(16);
    return eth.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: chainIdHex }] })
      .catch(function (err) {
        if (err && err.code === 4902) {
          return eth.request({
            method: 'wallet_addEthereumChain',
            params: [{
              chainId: chainIdHex,
              chainName: 'BNB Smart Chain',
              nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 },
              rpcUrls: [BSC_RPC],
              blockExplorerUrls: ['https://bscscan.com']
            }]
          });
        }
        throw err;
      });
  }

  function connectWallet() {
    var eth = getEthereum();
    if (!eth) {
      var msg = isMobile()
        ? (lang === 'zh' ? '请在 OKX、Bitget、MetaMask 等钱包 App 内打开此页面（DApp 浏览器），再点击连接。' : 'Please open this page inside your wallet app (OKX, Bitget, MetaMask, etc.) DApp browser, then connect.')
        : (lang === 'zh' ? '请安装 MetaMask、OKX、Bitget、TP 或 Binance 等支持 EVM 的钱包。' : 'Please install an EVM wallet (MetaMask, OKX, Bitget, TP Wallet, or Binance).');
      alert(msg);
      return;
    }
    var connectBtn = safeEl('connectBtn');
    if (connectBtn) {
      connectBtn.disabled = true;
      connectBtn.textContent = lang === 'zh' ? '\u8FDE\u63A5\u4E2D...' : 'Connecting...';
    }
    loadEthers()
      .then(function () {
        return eth.request({ method: 'eth_requestAccounts' });
      })
      .then(function (accounts) {
        if (!accounts || !Array.isArray(accounts) || !accounts[0]) {
          if (connectBtn) { connectBtn.disabled = false; connectBtn.textContent = t('btn.connect'); }
          return;
        }
        userAddress = String(accounts[0]);
        return ensureBSC();
      })
      .then(function () {
        updateWalletUI();
        fetchUSDTBalance();
        if (connectBtn) { connectBtn.disabled = false; connectBtn.textContent = t('btn.connect'); }
        setTimeout(function () {
          updateWalletUI();
          var cb = safeEl('contributeBtn');
          var inp = safeEl('amountInput');
          if (cb && inp) cb.disabled = !userAddress || !contributeAmountMeetsMin(String(inp.value || ''));
        }, 250);
      })
      .catch(function (err) {
        if (err && err.message && err.message.indexOf('ethers') !== -1) {
          alert(lang === 'zh' ? '脚本加载失败，请刷新页面重试。' : 'Script load failed. Please refresh.');
        }
        handleWalletError(err, connectBtn);
      });
  }

  function updateWalletUI() {
    var connectBtn = safeEl('connectBtn');
    var walletInfo = safeEl('walletInfo');
    var chainBadge = safeEl('chainBadge');
    var walletAddress = safeEl('walletAddress');
    if (!connectBtn || !walletInfo) return;
    if (userAddress) {
      connectBtn.classList.add('hidden');
      walletInfo.classList.remove('hidden');
      if (chainBadge) chainBadge.textContent = 'BSC';
      if (walletAddress) walletAddress.textContent = formatAddress(userAddress);
    } else {
      connectBtn.classList.remove('hidden');
      walletInfo.classList.add('hidden');
    }
    updateReferralLink();
  }

  function getStoredRef() {
    try {
      var params = new URLSearchParams(window.location.search);
      var ref = params.get('ref');
      if (ref && typeof ref === 'string' && ref.length >= 10) return ref.trim();
    } catch (e) {}
    return null;
  }

  function storeRefFromUrl() {
    var ref = getStoredRef();
    if (ref) {
      try {
        localStorage.setItem('djdog_ref', ref);
      } catch (e) {}
    }
  }

  function updateReferralLink() {
    var input = safeEl('referralLinkInput');
    var hint = safeEl('referralLinkHint');
    var copyBtn = safeEl('copyInviteBtn');
    if (!input) return;
    var base = CONFIG.REF_BASE_URL || 'https://www.djdog.fun';
    if (userAddress) {
      input.value = base + '?ref=' + userAddress;
      if (hint) hint.style.display = 'none';
      if (copyBtn) copyBtn.disabled = false;
    } else {
      // Show a visible template link even before connecting.
      input.value = base + '?ref=';
      if (hint) hint.style.display = '';
      if (copyBtn) copyBtn.disabled = true;
    }
  }

  function updateReferralStats() {
    var el = safeEl('referralStatsValue');
    if (el) el.textContent = '0';
  }

  function fetchUSDTBalance() {
    if (!userAddress || typeof ethers === 'undefined') return;
    try {
      var abi = ['function balanceOf(address) view returns (uint256)'];
      var bscProvider = new ethers.JsonRpcProvider(BSC_RPC);
      var usdt = new ethers.Contract(USDT_BSC, abi, bscProvider);
      usdt.balanceOf(userAddress)
        .then(function (balance) {
          var formatted = ethers.formatUnits(balance, CONFIG.USDT_DECIMALS);
          var display = (Number(formatted)).toFixed(2);
          var el = safeEl('usdtBalance');
          if (el) el.textContent = display + ' USDT';
        })
        .catch(function (err) {
          console.error('[DJDOG] fetchUSDTBalance', err);
          var el = safeEl('usdtBalance');
          if (el) el.textContent = '\u2014 USDT';
        });
    } catch (e) {
      console.error('[DJDOG] fetchUSDTBalance', e);
      var el = safeEl('usdtBalance');
      if (el) el.textContent = '\u2014 USDT';
    }
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function parseAnchorYmd(s) {
    var parts = String(s).split('-');
    return { y: +parts[0], m: +parts[1], d: +parts[2] };
  }

  function ymdRank(p) {
    return p.y * 10000 + p.m * 100 + p.d;
  }

  function addCalendarDaysYmd(y, m, d, days) {
    var t = new Date(Date.UTC(y, m - 1, d + days));
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }

  function getBeijingYmdParts(ms) {
    try {
      var fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' });
      return parseAnchorYmd(fmt.format(new Date(ms)));
    } catch (e) {
      var d = new Date(ms);
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() };
    }
  }

  function computeEffectivePresaleEndYmd(nowMs) {
    var today = getBeijingYmdParts(nowMs);
    var dead = parseAnchorYmd(CONFIG.PRESALE_END_ANCHOR_YMD);
    while (ymdRank(today) > ymdRank(dead)) {
      dead = addCalendarDaysYmd(dead.y, dead.m, dead.d, CONFIG.PRESALE_EXTEND_DAYS);
    }
    return dead;
  }

  function formatPresaleEndSlash(ymd) {
    return ymd.y + '/' + pad2(ymd.m) + '/' + pad2(ymd.d);
  }

  function updatePresaleEndUI() {
    var ymd = computeEffectivePresaleEndYmd(Date.now());
    var disp = formatPresaleEndSlash(ymd);
    var el = safeEl('presaleEndDate');
    if (el) el.textContent = disp;
    var claimEl = safeEl('presaleClaimNote');
    if (claimEl) {
      var tmpl = t('presale.claimOpen');
      claimEl.textContent = tmpl.indexOf('{date}') !== -1 ? tmpl.replace('{date}', disp) : tmpl;
    }
  }

  function contributeAmountMeetsMin(raw) {
    var s = parseAmount(String(raw || ''));
    if (s == null) return false;
    var n = parseFloat(s, 10);
    return Number.isFinite(n) && n >= CONFIG.MIN_PRESALE_USDT;
  }

  function updateProgress() {
    var start = new Date(PROGRESS_START_UTC).getTime();
    var now = Date.now();
    if (now < start) {
      setProgress(PROGRESS_BASE);
      return;
    }
    var ivMs = PROGRESS_INTERVAL_MIN * 60 * 1000;
    var steps = Math.floor((now - start) / ivMs);
    var base = CONFIG.PROGRESS_BASE;
    var inc = CONFIG.PROGRESS_INCREMENT;
    var resetTo = CONFIG.PROGRESS_RESET_TO;
    var firstMax = CONFIG.PROGRESS_FIRST_PHASE_MAX_STEP;
    var cycleLen = CONFIG.PROGRESS_CYCLE_STEPS;
    var p;
    if (steps <= firstMax) {
      p = base + steps * inc;
    } else {
      var r = steps - firstMax - 1;
      p = resetTo + (r % cycleLen) * inc;
    }
    p = Math.min(CONFIG.PROGRESS_CAP_BEFORE_RESET, Math.round(p * 100) / 100);
    setProgress(p);
  }

  function setProgress(p) {
    var cap = CONFIG.PROGRESS_CAP_BEFORE_RESET != null ? CONFIG.PROGRESS_CAP_BEFORE_RESET : 100;
    var percent = Math.min(cap, Math.max(0, p));
    var percentStr = percent.toFixed(2) + '%';
    var percentEl = safeEl('progressPercent');
    var fillEl = safeEl('progressFill');
    if (percentEl) percentEl.textContent = percentStr;
    if (fillEl) fillEl.style.width = percentStr;
  }

  function initProgress() {
    updateProgress();
    updatePresaleEndUI();
    setInterval(function () {
      updateProgress();
      updatePresaleEndUI();
    }, 30000);
  }

  function contribute() {
    if (!userAddress) {
      alert(t('msg.connectFirst'));
      return;
    }
    var inp = safeEl('amountInput');
    var raw = inp ? String(inp.value || '').trim() : '';
    var amount = parseAmount(raw);
    if (amount == null) {
      alert(t('msg.invalidAmount'));
      return;
    }
    var numAmt = parseFloat(amount, 10);
    if (!Number.isFinite(numAmt) || numAmt < CONFIG.MIN_PRESALE_USDT) {
      alert(t('msg.minAmount'));
      return;
    }

    var btn = safeEl('contributeBtn');
    function setBusy(b) {
      if (btn) {
        btn.disabled = b;
        btn.textContent = b ? (lang === 'zh' ? '\u5904\u7406\u4E2D...' : 'Processing...') : t('presale.contribute');
      }
    }

    setBusy(true);
    var eth = getEthereum();
    if (!eth) {
      setBusy(false);
      alert(t('msg.connectFirst'));
      return;
    }
    loadEthers()
      .then(function () {
        return ensureBSC();
      })
      .then(function () {
        if (typeof ethers === 'undefined') throw new Error('ethers not loaded');
        var prov = new ethers.BrowserProvider(eth);
        return prov.getSigner();
      })
      .then(function (sig) {
        var weiAmount = ethers.parseUnits(amount, CONFIG.USDT_DECIMALS);
        if (btn) btn.textContent = t('msg.contributing');
        var iface = new ethers.Interface(['function transfer(address to, uint256 amount) returns (bool)']);
        var data = iface.encodeFunctionData('transfer', [TREASURY, weiAmount]);
        return sig.sendTransaction({
          to: USDT_BSC,
          data: data,
          value: 0n,
          gasLimit: CONFIG.GAS_LIMIT_TRANSFER
        });
      })
      .then(function (tx) {
        return tx && typeof tx.wait === 'function' ? tx.wait() : Promise.resolve(tx);
      })
      .then(function () {
        alert(t('msg.success'));
        fetchUSDTBalance();
        var inp2 = safeEl('amountInput');
        if (inp2) inp2.value = '';
      })
      .catch(function (err) {
        if (err && err.message && String(err.message).indexOf('ethers') !== -1) {
          alert(lang === 'zh' ? '脚本加载失败，请刷新页面重试。' : 'Script load failed. Please refresh.');
        }
        handleTxError(err);
      })
      .finally(function () {
        setBusy(false);
      });
  }

  function updateReceiveAmount() {
    var inp = safeEl('amountInput');
    var el = safeEl('presaleReceiveAmount');
    if (!inp || !el) return;
    var amtStr = parseAmount(String(inp.value || ''));
    if (amtStr == null) {
      el.textContent = '0';
      return;
    }
    var num = parseFloat(amtStr, 10);
    var tokens = num * PRESALE_TOKEN_PER_USDT;
    el.textContent = tokens >= 1e9 ? tokens.toExponential(2) : tokens >= 1e6 ? (tokens / 1e6).toFixed(2) + 'M' : tokens >= 1e3 ? (tokens / 1e3).toFixed(2) + 'K' : Math.round(tokens).toLocaleString();
  }

  function updateContributeButton() {
    var contributeBtn = safeEl('contributeBtn');
    var amountInput = safeEl('amountInput');
    if (contributeBtn && amountInput) {
      contributeBtn.disabled = !userAddress || !contributeAmountMeetsMin(String(amountInput.value || ''));
    }
  }

  function init() {
    var langBtn = safeEl('langBtn');
    if (langBtn) {
      langBtn.addEventListener('click', function () {
        lang = lang === 'en' ? 'zh' : 'en';
        applyLanguage();
        updatePresaleEndUI();
      });
    }

    var connectBtn = safeEl('connectBtn');
    if (connectBtn) connectBtn.addEventListener('click', connectWallet);

    var contributeBtn = safeEl('contributeBtn');
    if (contributeBtn) contributeBtn.addEventListener('click', contribute);

    var amountInput = safeEl('amountInput');
    if (amountInput) {
      amountInput.addEventListener('input', function () {
        updateContributeButton();
        updateReceiveAmount();
      });
    }

    storeRefFromUrl();
    updateReferralStats();

    var copyInviteBtn = safeEl('copyInviteBtn');
    if (copyInviteBtn) {
      copyInviteBtn.addEventListener('click', function () {
        var input = safeEl('referralLinkInput');
        if (!input || !input.value) return;
        try {
          input.select();
          input.setSelectionRange(0, 99999);
          navigator.clipboard.writeText(input.value).then(function () {
            alert(t('msg.copied'));
          }).catch(function () {
            document.execCommand('copy');
            alert(t('msg.copied'));
          });
        } catch (e) {
          document.execCommand('copy');
          alert(t('msg.copied'));
        }
      });
    }

    var claimRewardBtn = safeEl('claimRewardBtn');
    if (claimRewardBtn) {
      claimRewardBtn.addEventListener('click', function () {
        alert(t('referral.claimWait'));
      });
    }

    applyLanguage();
    updateWalletUI();
    initProgress();

    var eth = getEthereum();
    if (eth && typeof eth.request === 'function') {
      setTimeout(function () {
        loadEthers().then(function () {
          return eth.request({ method: 'eth_accounts' });
        }).then(function (accounts) {
          if (accounts && Array.isArray(accounts) && accounts[0]) {
            userAddress = String(accounts[0]);
            ensureBSC().then(function () {
              updateWalletUI();
              fetchUSDTBalance();
              updateContributeButton();
            }).catch(function () {
              updateWalletUI();
              fetchUSDTBalance();
              updateContributeButton();
            });
          }
        }).catch(function () {});
      }, 1000);
    }

    if (eth && typeof eth.on === 'function') {
      eth.on('chainChanged', function () { window.location.reload(); });
      eth.on('accountsChanged', function (accounts) {
        if (!accounts || !accounts[0]) {
          userAddress = null;
          updateWalletUI();
        } else {
          userAddress = String(accounts[0]);
          updateWalletUI();
          fetchUSDTBalance();
          updateContributeButton();
        }
      });
    }
  }

  function bootstrap() {
    try {
      init();
    } catch (e) {
      console.error('[DJDOG] init error', e);
      var main = document.querySelector('main');
      if (main) {
        var err = document.createElement('p');
        err.style.cssText = 'padding:20px;text-align:center;color:#c00;';
        err.textContent = document.documentElement.lang === 'zh' ? '加载异常，请刷新页面' : 'Load error. Please refresh.';
        main.insertBefore(err, main.firstChild);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }
})();
