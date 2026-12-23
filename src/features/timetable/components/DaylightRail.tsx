import React, { useId } from 'react';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { skyPalettes } from '@/components/sky/skyPalette';
import { mix } from '@/theme';
import { getDaylight, type DayWindow } from '../timelineLayout';

export const RAIL_WIDTH = 6;

const [deepBlue, blue, paleBlue] = skyPalettes.day.sky;
const [nightBlue, , sunset] = skyPalettes.evening.sky;
/** The sky at night, at sunrise and sunset, in the morning and at noon, matching the steps of `getDaylight`. */
const SKY = [nightBlue, sunset, mix(blue, paleBlue, 0.35), mix(blue, deepBlue, 0.5)];

function skyColor(minute: number): string {
  const light = getDaylight(minute);
  const step = Math.min(Math.floor(light), SKY.length - 2);
  return mix(SKY[step], SKY[step + 1], light - step);
}

const STEP_MINUTES = 30;

/** A thin line down the day in the colours of the sky at each hour. */
export function DaylightRail({ window, height }: { window: DayWindow; height: number }) {
  const gradientId = `daylight-${useId().replace(/\W/g, '')}`;
  const length = window.end - window.start;
  const stops = Array.from({ length: length / STEP_MINUTES + 1 }, (_, index) => index * STEP_MINUTES);

  return (
    <Svg width={RAIL_WIDTH} height={height} aria-hidden>
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          {stops.map((minutes) => (
            <Stop key={minutes} offset={minutes / length} stopColor={skyColor(window.start + minutes)} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width={RAIL_WIDTH} height={height} rx={RAIL_WIDTH / 2} fill={`url(#${gradientId})`} />
    </Svg>
  );
}
