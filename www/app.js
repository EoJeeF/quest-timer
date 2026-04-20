(() => {
  let timerLoopId = null;
  const CHANNEL_ID = 'quest-alerts-v3';

  function isNativeCapacitor() {
    return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  }

  function getLocalNotificationsPlugin() {
    return window.Capacitor?.Plugins?.LocalNotifications || null;
  }

  async function requestNotification() {
    try {
      if (isNativeCapacitor()) {
        const LocalNotifications = getLocalNotificationsPlugin();

        if (!LocalNotifications) {
          alert('Plugin de notificação não encontrado no app.');
          return;
        }

        const perm = await LocalNotifications.requestPermissions();

        if (perm.display !== 'granted') {
          alert('Permissão de notificação não concedida.');
          return;
        }

        await LocalNotifications.createChannel({
          id: CHANNEL_ID,
          name: 'Quest Alerts',
          description: 'Alertas da quest',
          importance: 5,
          sound: 'quest_alert',
          vibration: true,
          visibility: 1
        });

        alert('Notificações com som ativadas.');
        return;
      }

      if (!('Notification' in window)) {
        alert('Seu navegador não suporta notificações.');
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        alert('Notificações ativadas.');
      } else {
        alert('Permissão de notificação não concedida.');
      }
    } catch (error) {
      console.error('Erro ao ativar notificações:', error);
      alert('Não foi possível ativar as notificações.');
    }
  }

  async function notifyUser() {
    try {
      if (isNativeCapacitor()) {
        const LocalNotifications = getLocalNotificationsPlugin();
        if (!LocalNotifications) return;

        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') return;

        await LocalNotifications.schedule({
          notifications: [
            {
              id: 1,
              title: 'Quest pronta!',
              body: 'Já pode fazer novamente!',
              channelId: CHANNEL_ID,
              schedule: { at: new Date(Date.now() + 300) }
            }
          ]
        });
        return;
      }

      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Quest pronta!', {
          body: 'Já pode fazer novamente!'
        });
      }
    } catch (error) {
      console.error('Erro ao enviar notificação:', error);
    }
  }

  function saveTime() {
    const value = document.getElementById('timeSelect').value;
    localStorage.setItem('questTime', value);
  }

  function getTime() {
    const saved = parseInt(localStorage.getItem('questTime'), 10);
    return [8, 12, 24].includes(saved) ? saved : 8;
  }

  function loadTime() {
    const saved = String(getTime());
    document.getElementById('timeSelect').value = saved;
  }

  function startTimer() {
    const hours = getTime();
    const total = hours * 60 * 60 * 1000;

    localStorage.setItem('total', total);
    localStorage.setItem('end', Date.now() + total);
    localStorage.removeItem('done');

    const hud = document.getElementById('hud');
    hud.classList.remove('complete');

    update();
  }

  function applyBoost(multiplier) {
    const end = +localStorage.getItem('end');
    if (!end) return;

    const now = Date.now();
    const remaining = end - now;
    if (remaining <= 0) return;

    localStorage.setItem('end', now + (remaining * multiplier));
    localStorage.removeItem('done');
    document.getElementById('hud').classList.remove('complete');
    update();
  }

  function setReino(reino) {
    const hud = document.getElementById('hud');
    hud.classList.remove('shinsoo', 'chunjo', 'jinno');
    hud.classList.add(reino);

    if (reino === 'shinsoo') {
      document.body.style.setProperty('--bg-image', "url('bg1.jpg')");
    } else if (reino === 'chunjo') {
      document.body.style.setProperty('--bg-image', "url('bg2.jpg')");
    } else if (reino === 'jinno') {
      document.body.style.setProperty('--bg-image', "url('bg3.jpg')");
    }

    localStorage.setItem('reino', reino);
  }

  function loadReino() {
    const reino = localStorage.getItem('reino');
    if (!reino) return;
    setReino(reino);
  }

  function autoBoost() {
    const end = +localStorage.getItem('end');
    if (!end) {
      alert('Inicie a quest primeiro.');
      return;
    }

    const now = Date.now();
    const remaining = end - now;

    let targetMin = parseInt(document.getElementById('targetInput').value, 10);
    if (isNaN(targetMin) || targetMin <= 0) {
      targetMin = 60;
    }

    const target = targetMin * 60 * 1000;

    let best = null;
    const queue = [{ time: remaining, seq: [] }];
    const visited = new Set();

    while (queue.length > 0) {
      const current = queue.shift();
      const key = Math.round(current.time);

      if (visited.has(key)) continue;
      visited.add(key);

      const diff = current.time - target;

      if (current.time >= target) {
        if (!best || diff < best.diff) {
          best = {
            final: current.time,
            seq: current.seq,
            diff
          };
        }
      }

      if (current.seq.length >= 10) continue;

      const options = [
        { m: 0.7, label: '30%' },
        { m: 0.8, label: '20%' },
        { m: 0.9, label: '10%' }
      ];

      for (const opt of options) {
        const newTime = current.time * opt.m;
        if (newTime < target * 0.5) continue;

        queue.push({
          time: newTime,
          seq: [...current.seq, opt.label]
        });
      }
    }

    if (!best) {
      alert('Nenhuma combinação encontrada.');
      return;
    }

    const finalMin = Math.round(best.final / 60000);
    const count = { '30%': 0, '20%': 0, '10%': 0 };

    best.seq.forEach(boost => {
      count[boost]++;
    });

    const msg =
`Melhor combinação:
Alvo: ${targetMin} min
Resultado: ~${finalMin} min

30%: ${count['30%']}
20%: ${count['20%']}
10%: ${count['10%']}

Aplicar?`;

    if (confirm(msg)) {
      localStorage.setItem('end', now + best.final);
      localStorage.removeItem('done');
      document.getElementById('hud').classList.remove('complete');
      update();
    }
  }

  function confirmQuest() {
    const hud = document.getElementById('hud');
    hud.classList.remove('complete');

    localStorage.removeItem('end');
    localStorage.removeItem('total');
    localStorage.removeItem('done');

    document.getElementById('timer').innerText = 'Reiniciando...';
    document.getElementById('bar').style.width = '0%';

    if (timerLoopId) {
      clearTimeout(timerLoopId);
      timerLoopId = null;
    }

    setTimeout(() => {
      startTimer();
    }, 1000);
  }

  function update() {
    if (timerLoopId) {
      clearTimeout(timerLoopId);
      timerLoopId = null;
    }

    const end = +localStorage.getItem('end');
    const total = +localStorage.getItem('total');

    if (!end || !total) {
      document.getElementById('timer').innerText = 'Sem timer ativo';
      document.getElementById('bar').style.width = '0%';
      return;
    }

    const remaining = end - Date.now();

    if (remaining <= 0) {
      if (localStorage.getItem('done') === 'true') {
        document.getElementById('timer').innerText = 'Pronto!';
        document.getElementById('bar').style.width = '100%';
        return;
      }

      localStorage.setItem('done', 'true');
      notifyUser();
      document.getElementById('hud').classList.add('complete');
      document.getElementById('bar').style.width = '100%';
      document.getElementById('timer').innerText = 'Pronto!';
      return;
    }

    const h = Math.floor(remaining / 3600000);
    const m = Math.floor((remaining % 3600000) / 60000);
    const s = Math.floor((remaining % 60000) / 1000);

    document.getElementById('timer').innerText = `${h}h ${m}m ${s}s`;

    const progress = 100 - ((remaining / total) * 100);
    document.getElementById('bar').style.width = `${progress}%`;

    timerLoopId = setTimeout(update, 1000);
  }

  window.requestNotification = requestNotification;
  window.saveTime = saveTime;
  window.startTimer = startTimer;
  window.applyBoost = applyBoost;
  window.setReino = setReino;
  window.autoBoost = autoBoost;
  window.confirmQuest = confirmQuest;

  loadTime();
  loadReino();
  update();
})();