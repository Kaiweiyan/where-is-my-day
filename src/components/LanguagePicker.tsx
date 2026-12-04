import { useState } from 'react';
import {
  changeLanguage,
  LANGUAGE_SETTINGS,
  type LanguageSetting,
  loadLanguageSetting,
} from '../lib/language';
import { t } from '../strings';

/** System / English / 繁體中文; picking another language restarts the app in it. */
export function LanguagePicker() {
  const [setting, setSetting] = useState<LanguageSetting>(loadLanguageSetting);
  return (
    <div className="theme-options language-options" role="radiogroup" aria-label={t.language}>
      {LANGUAGE_SETTINGS.map((option) => (
        <button
          key={option}
          type="button"
          role="radio"
          aria-checked={setting === option}
          className="theme-option"
          // each language's own name stays in that language, so it can be found either way
          lang={option === 'en' ? 'en' : option === 'zh' ? 'zh-Hant-TW' : undefined}
          onClick={() => {
            setSetting(option);
            changeLanguage(option);
          }}
        >
          {t.languageNames[option]}
        </button>
      ))}
    </div>
  );
}
