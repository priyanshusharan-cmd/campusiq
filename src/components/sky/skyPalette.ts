export type SkyMode = 'day' | 'evening' | 'night' | 'cloudy' | 'rain';

export interface SkyPalette {
  sky: readonly [top: string, middle: string, horizon: string];
  hills: readonly [back: string, middle: string, front: string];
  wall: string;
  tower: string;
  trim: string;
  opening: string;
  dome: string;
  treeLeft: readonly [string, string];
  treeRight: readonly [string, string];
  trunk: string;
}

const day: SkyPalette = {
  sky: ['#1C66CC', '#5FA2EE', '#D3E9FF'],
  hills: ['#9ED3A0', '#5FB074', '#3B8F5A'],
  wall: '#EFB27C',
  tower: '#E29A60',
  trim: '#B9532F',
  opening: '#8C3F27',
  dome: '#FBE3C8',
  treeLeft: ['#2F8455', '#49A06E'],
  treeRight: ['#E4572E', '#F47B4F'],
  trunk: '#5B4636',
};

const evening: SkyPalette = {
  sky: ['#33408F', '#A05A93', '#FFB37A'],
  hills: ['#7F8F86', '#4F7A6C', '#335E55'],
  wall: '#DE9468',
  tower: '#C87D52',
  trim: '#8E3D2C',
  opening: '#FFD98A',
  dome: '#F6CDA8',
  treeLeft: ['#2C6555', '#3D7B69'],
  treeRight: ['#B9482F', '#D2654A'],
  trunk: '#42332B',
};

const night: SkyPalette = {
  sky: ['#0B1030', '#1B2558', '#3B4A8F'],
  hills: ['#232C5B', '#1B2349', '#141A38'],
  wall: '#2A3260',
  tower: '#222A53',
  trim: '#1A2146',
  opening: '#FFD977',
  dome: '#343D72',
  treeLeft: ['#1D2650', '#27316A'],
  treeRight: ['#232C5B', '#2C3670'],
  trunk: '#141A38',
};

const rain: SkyPalette = {
  sky: ['#3F5570', '#5F7892', '#B4C3D0'],
  hills: ['#7E9C93', '#5E8076', '#466459'],
  wall: '#B9866B',
  tower: '#A67258',
  trim: '#7A4A3B',
  opening: '#5E4038',
  dome: '#CFA893',
  treeLeft: ['#4F7567', '#5E8576'],
  treeRight: ['#9A5B4C', '#AE6E5E'],
  trunk: '#4A3B33',
};

const cloudy: SkyPalette = { ...day, sky: ['#33689F', '#7FA5C9', '#DDE9F3'], hills: ['#9CC4A6', '#669F7D', '#477F62'] };

export const skyPalettes: Record<SkyMode, SkyPalette> = { day, evening, night, cloudy, rain };
