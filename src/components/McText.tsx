import React from 'react';
import { parseMinecraftText } from '../core/mcColors';

const MOCK_PAPI: Record<string, string> = {
  '%player_name%': 'Steve',
  '%vault_eco_balance%': '1250',
  '%vault_eco_balance_formatted%': '1,250',
  '%bungee_survival%': '42',
  '%statistic_time_played%': '18小时',
  '%deluxemenus_meta_menu_clicks_INTEGER_0%': '7',
  '%player_level%': '30',
  '%player_world%': 'world',
};

export function applyMockPlaceholders(text: string, enabled: boolean): string {
  if (!enabled) return text;
  let out = text;
  for (const [k, v] of Object.entries(MOCK_PAPI)) {
    out = out.split(k).join(v);
  }
  return out;
}

interface McTextProps {
  text: string;
  defaultColor?: string;
  defaultItalic?: boolean;
  mockPlaceholders?: boolean;
  strictLegacy?: boolean;
  className?: string;
}

export const McText: React.FC<McTextProps> = ({
  text,
  defaultColor = '#FFFFFF',
  defaultItalic = false,
  mockPlaceholders = false,
  strictLegacy = true,
  className = '',
}) => {
  const processed = applyMockPlaceholders(text, mockPlaceholders);
  const spans = parseMinecraftText(processed, defaultColor, defaultItalic, strictLegacy);

  if (spans.length === 0) {
    return <span className={className}>&nbsp;</span>;
  }

  return (
    <span className={className}>
      {spans.map((span, idx) => (
        <span
          key={idx}
          className={span.obfuscated ? 'mc-obfuscated' : undefined}
          style={{
            color: span.color,
            fontWeight: span.bold ? 700 : 400,
            fontStyle: span.italic ? 'italic' : 'normal',
            textDecoration: [
              span.underline ? 'underline' : '',
              span.strikethrough ? 'line-through' : '',
            ]
              .filter(Boolean)
              .join(' ') || undefined,
            textShadow: '1px 1px 0 rgba(0, 0, 0, 0.72)',
          }}
        >
          {span.text}
        </span>
      ))}
    </span>
  );
};
