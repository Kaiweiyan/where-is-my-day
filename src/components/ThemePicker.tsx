import type { ReactNode } from 'react';
import {
  LIGHT_THEME_IDS,
  setThemeSettings,
  THEME_IDS,
  THEME_SWATCH,
  type ThemeChoice,
  type ThemeId,
  useThemeSettings,
} from '../lib/theme';
import { t } from '../strings';

function Swatch({ id }: { id: ThemeId }) {
  return (
    <span className="theme-swatch" aria-hidden="true">
      {THEME_SWATCH[id].map((c, i) => (
        <span key={i} style={{ background: c }} />
      ))}
    </span>
  );
}

function Option({
  checked,
  label,
  swatch,
  onSelect,
}: {
  checked: boolean;
  label: string;
  swatch: ReactNode;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      className="theme-option"
      onClick={onSelect}
    >
      {swatch}
      {label}
    </button>
  );
}

export function ThemePicker() {
  const { choice, systemLight } = useThemeSettings();
  const choices: ThemeChoice[] = [...THEME_IDS, 'system'];
  return (
    <>
      <div className="theme-options" role="radiogroup" aria-label={t.theme}>
        {choices.map((c) => (
          <Option
            key={c}
            checked={choice === c}
            label={t.themeNames[c]}
            onSelect={() => setThemeSettings({ choice: c })}
            swatch={
              c === 'system' ? (
                <span className="theme-system-auto" aria-hidden="true">
                  <span style={{ background: THEME_SWATCH[systemLight][0] }} />
                  <span style={{ background: THEME_SWATCH.d[0] }} />
                </span>
              ) : (
                <Swatch id={c} />
              )
            }
          />
        ))}
      </div>
      {choice === 'system' && (
        <>
          <p className="theme-subhead" id="light-theme-label">
            {t.lightTheme}
          </p>
          <div className="theme-options" role="radiogroup" aria-labelledby="light-theme-label">
            {LIGHT_THEME_IDS.map((id) => (
              <Option
                key={id}
                checked={systemLight === id}
                label={t.themeNames[id]}
                onSelect={() => setThemeSettings({ systemLight: id })}
                swatch={<Swatch id={id} />}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
