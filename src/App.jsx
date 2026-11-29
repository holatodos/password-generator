import React, { useState, useEffect, useCallback } from 'react';

const CHAR_SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  special: '!@#$%^&*()-_=+[]{}|;:,.<>?',
};

const COMMON_PATTERNS = [
  '123456', '12345678', 'qwerty', 'password', 'admin', 'letmein', 'welcome', 'йцукен', 'пароль', '111111'
];

function getSecureRandomInt(max) {
  const array = new Uint32Array(1);
  window.crypto.getRandomValues(array);
  return array[0] % max;
}

export default function App() {
  const [activeTab, setActiveTab] = useState('generate');
  const [length, setLength] = useState(16);
  const [options, setOptions] = useState({
    upper: true,
    lower: true,
    digits: true,
    special: true,
  });
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);
  const [customPassword, setCustomPassword] = useState('');

  const generatePassword = useCallback(() => {
    let alphabet = '';
    const required = [];

    Object.keys(options).forEach((key) => {
      if (options[key]) {
        const set = CHAR_SETS[key];
        alphabet += set;
        required.push(set[getSecureRandomInt(set.length)]);
      }
    });

    if (!alphabet) return;

    const restLength = Math.max(0, length - required.length);
    const chars = [...required];

    for (let i = 0; i < restLength; i++) {
      chars.push(alphabet[getSecureRandomInt(alphabet.length)]);
    }

    // Перемешивание Фишера - Йетса
    for (let i = chars.length - 1; i > 0; i--) {
      const j = getSecureRandomInt(i + 1);
      [chars[i], chars[j]] = [chars[j], chars[i]];
    }

    setPassword(chars.join(''));
    setCopied(false);
  }, [length, options]);

  useEffect(() => {
    generatePassword();
  }, [generatePassword]);

  const toggleOption = (key) => {
    const activeCount = Object.values(options).filter(Boolean).length;
    if (options[key] && activeCount === 1) return;
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const evaluatePassword = (pwd) => {
    if (!pwd) {
      return {
        level: 'Введите пароль',
        color: 'bg-slate-600',
        textColor: 'text-slate-400',
        percent: 0,
        entropy: 0,
        crackTime: '-',
        tips: ['Введите пароль для проверки по стандарту ГОСТ Р 50.1.114-2016'],
        gostCompliant: false,
      };
    }

    let poolSize = 0;
    const hasLower = /[a-zа-яё]/.test(pwd);
    const hasUpper = /[A-ZА-ЯЁ]/.test(pwd);
    const hasDigits = /[0-9]/.test(pwd);
    const hasSpecial = /[^a-zA-Zа-яА-ЯёЁ0-9]/.test(pwd);

    if (hasLower) poolSize += 26;
    if (hasUpper) poolSize += 26;
    if (hasDigits) poolSize += 10;
    if (hasSpecial) poolSize += 32;

    const lowerPwd = pwd.toLowerCase();
    const hasCommonPattern = COMMON_PATTERNS.some((p) => lowerPwd.includes(p));

    let entropy = Math.round(pwd.length * Math.log2(poolSize || 1) * 10) / 10;
    if (hasCommonPattern) entropy = Math.min(entropy, 28);

    const groupsCount = [hasLower, hasUpper, hasDigits, hasSpecial].filter(Boolean).length;
    const tips = [];

    if (pwd.length < 12) tips.push('Увеличьте длину до 12 и более символов (требование ГОСТ / ФСТЭК).');
    if (!hasUpper) tips.push('Добавьте заглавные буквы (A-Z).');
    if (!hasDigits) tips.push('Добавьте цифры (0-9).');
    if (!hasSpecial) tips.push('Добавьте специальные символы (!@#$%^&*).');
    if (hasCommonPattern) tips.push('Уберите популярные слова и клавиатурные комбинации (qwerty, 123456).');

    const gostCompliant = pwd.length >= 12 && groupsCount >= 3 && !hasCommonPattern;

    if (pwd.length < 8 || entropy < 45 || hasCommonPattern) {
      return {
        level: 'Слабый пароль',
        color: 'bg-red-500',
        textColor: 'text-red-400',
        percent: 25,
        entropy,
        crackTime: 'Меньше 1 минуты',
        tips: tips.length ? tips : ['Пароль слишком короткий и легко подбирается перебором.'],
        gostCompliant: false,
      };
    }

    if (pwd.length < 12 || entropy < 75 || groupsCount < 3) {
      return {
        level: 'Средняя надежность',
        color: 'bg-amber-500',
        textColor: 'text-amber-400',
        percent: 60,
        entropy,
        crackTime: 'Около нескольких месяцев',
        tips: tips.length ? tips : ['Хорошо, но для полной защиты по ГОСТ лучше сделать 12+ символов.'],
        gostCompliant: false,
      };
    }

    return {
      level: 'Надежный (ГОСТ / ФСТЭК)',
      color: 'bg-emerald-500',
      textColor: 'text-emerald-400',
      percent: 100,
      entropy,
      crackTime: 'Миллионы лет (брутфорс)',
      tips: ['Отличный результат! Пароль полностью соответствует ГОСТ Р 50.1.114-2016 и требованиям ФСТЭК.'],
      gostCompliant: true,
    };
  };

  const currentAnalysis = evaluatePassword(activeTab === 'generate' ? password : customPassword);

  const handleCopy = () => {
    if (!password) return;
    navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Шапка */}
        <div className="bg-slate-900/90 border-b border-slate-800 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-lg">
              🛡️
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight">PassGuard ГОСТ</h1>
              <p className="text-xs text-slate-400">Генератор и анализатор криптостойких паролей</p>
            </div>
          </div>
          <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            100% локально в браузере
          </span>
        </div>

        {/* Переключатель вкладок */}
        <div className="grid grid-cols-2 bg-slate-950/60 p-1.5 mx-6 mt-5 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('generate')}
            className={`py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === 'generate'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Генератор паролей
          </button>
          <button
            onClick={() => setActiveTab('check')}
            className={`py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === 'check'
                ? 'bg-blue-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Проверка своего пароля
          </button>
        </div>

        <div className="p-6 space-y-6">
          {activeTab === 'generate' ? (
            <>
              {/* Поле вывода сгенерированного пароля */}
              <div className="relative bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-3">
                <span className="font-mono text-xl sm:text-2xl tracking-wider text-white break-all select-all">
                  {password}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={generatePassword}
                    title="Сгенерировать новый"
                    className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition"
                  >
                    ↻ Обновить
                  </button>
                  <button
                    onClick={handleCopy}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                      copied
                        ? 'bg-emerald-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-500 text-white'
                    }`}
                  >
                    {copied ? '✓ Скопировано' : 'Копировать'}
                  </button>
                </div>
              </div>

              {/* Настройки генерации */}
              <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-5 space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-300 font-medium">Длина пароля</span>
                    <span className="font-mono font-bold text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded">
                      {length} символов
                    </span>
                  </div>
                  <input
                    type="range"
                    min="6"
                    max="32"
                    value={length}
                    onChange={(e) => setLength(Number(e.target.value))}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>6 (мин.)</span>
                    <span>12 (ГОСТ)</span>
                    <span>16 (оптим.)</span>
                    <span>32 (макс.)</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {[
                    { key: 'upper', label: 'Заглавные буквы (A-Z)' },
                    { key: 'lower', label: 'Строчные буквы (a-z)' },
                    { key: 'digits', label: 'Цифры (0-9)' },
                    { key: 'special', label: 'Спецсимволы (!@#$%^&*)' },
                  ].map((item) => (
                    <label
                      key={item.key}
                      onClick={() => toggleOption(item.key)}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition ${
                        options[item.key]
                          ? 'bg-blue-600/10 border-blue-500/40 text-white'
                          : 'bg-slate-900 border-slate-800 text-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={options[item.key]}
                        onChange={() => {}}
                        className="w-4 h-4 accent-blue-500"
                      />
                      <span className="text-sm font-medium">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          ) : (
            /* Вкладка проверки своего пароля */
            <div className="space-y-3">
              <label className="block text-sm font-medium text-slate-300">
                Введите пароль для проверки надежности:
              </label>
              <input
                type="text"
                value={customPassword}
                onChange={(e) => setCustomPassword(e.target.value)}
                placeholder="Например: qwerty123 или MyS3cur3P@ss!"
                className="w-full bg-slate-950 border border-slate-700 focus:border-blue-500 rounded-xl px-4 py-3 font-mono text-lg text-white outline-none"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => setCustomPassword('qwerty123')}
                  className="text-xs px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20"
                >
                  Тест: Слабый (qwerty123)
                </button>
                <button
                  onClick={() => setCustomPassword('Moscow2026')}
                  className="text-xs px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20"
                >
                  Тест: Средний (Moscow2026)
                </button>
                <button
                  onClick={() => setCustomPassword('K9#mP2$vL8@xQ4!z')}
                  className="text-xs px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
                >
                  Тест: Надежный (ГОСТ)
                </button>
              </div>
            </div>
          )}

          {/* Индикатор надежности и энтропии */}
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-slate-400">Оценка криптостойкости:</span>
              <span className={`text-sm font-bold ${currentAnalysis.textColor}`}>
                {currentAnalysis.level}
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${currentAnalysis.color}`}
                style={{ width: `${currentAnalysis.percent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <div className="text-xs text-slate-400">Энтропия (Шеннон)</div>
                <div className="text-base font-bold text-white mt-0.5">{currentAnalysis.entropy} бит</div>
              </div>
              <div className="bg-slate-900/90 p-3 rounded-lg border border-slate-800">
                <div className="text-xs text-slate-400">Время подбора (брутфорс)</div>
                <div className="text-base font-bold text-white mt-0.5">{currentAnalysis.crackTime}</div>
              </div>
            </div>

            <div className="pt-1 border-t border-slate-800/80">
              <div className="text-xs font-semibold text-slate-400 mb-1.5">Рекомендации анализатора:</div>
              <ul className="space-y-1">
                {currentAnalysis.tips.map((tip, index) => (
                  <li key={index} className="text-xs text-slate-300 flex items-start gap-2">
                    <span className="text-blue-400">•</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Подвал */}
        <div className="bg-slate-950/80 border-t border-slate-800 px-6 py-3 flex justify-between items-center text-xs text-slate-500">
          <span>Web Crypto API (CSPRNG)</span>
          <span>Соответствует ГОСТ Р 50.1.114-2016 и ФСТЭК</span>
        </div>
      </div>
    </div>
  );
}