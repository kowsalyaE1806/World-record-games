(function (global) {
  'use strict';

  const RM = (global.RuinsMapping = global.RuinsMapping || {});

  RM.TILE_SIZE = 40;
  RM.VIEWPORT_WIDTH = 960;
  RM.VIEWPORT_HEIGHT = 600;
  RM.TOTAL_LEVELS = 3;
  RM.STORAGE_KEY = 'ruins_mapping_save_v1';

  RM.TILES = {
    WALL: '#',
    FLOOR: '.',
    MOSS: ',',
    CHASM: '~',
    SECRET: 'S',
    START: 'P',
    EXIT: 'E',
  };

  RM.PLAYER_CONFIG = {
    RADIUS: 13,
    SPEED: 185,
    MAX_HEALTH: 3,
    INVULN_DURATION: 1.35,
    INTERACT_RANGE: 54,
    PUSH_HOLD_TIME: 0.09,
    PUSH_SLIDE_TIME: 0.16,
  };

  RM.SCORE_CONFIG = {
    FRAGMENT: 250,
    GEM: 100,
    SECRET: 150,
    PUZZLE: 120,
    NO_DAMAGE_BONUS: 300,
    TIME_BONUS_MAX: 400,
  };

  RM.RUNE_COLORS = {
    amber: {
      main: '#f5b041',
      glow: 'rgba(245, 176, 65, 0.45)',
      dark: '#8d5612',
      label: 'Amber',
    },
    cyan: {
      main: '#48d1cc',
      glow: 'rgba(72, 209, 204, 0.45)',
      dark: '#146664',
      label: 'Cyan',
    },
    emerald: {
      main: '#52d681',
      glow: 'rgba(82, 214, 129, 0.45)',
      dark: '#186a3b',
      label: 'Emerald',
    },
    violet: {
      main: '#b689ff',
      glow: 'rgba(182, 137, 255, 0.45)',
      dark: '#57338f',
      label: 'Violet',
    },
    sun: {
      main: '#ffbe3b',
      glow: 'rgba(255, 190, 59, 0.5)',
      dark: '#966109',
      label: 'Sun',
    },
    moon: {
      main: '#7ec8ff',
      glow: 'rgba(126, 200, 255, 0.5)',
      dark: '#1d5688',
      label: 'Moon',
    },
    star: {
      main: '#ff7ee2',
      glow: 'rgba(255, 126, 226, 0.5)',
      dark: '#7c1d6a',
      label: 'Star',
    },
    sanctum: {
      main: '#ffd76a',
      glow: 'rgba(255, 215, 106, 0.55)',
      dark: '#7f5b12',
      label: 'Tri-Seal',
    },
  };

  RM.GAME_STATES = {
    MENU: 'MENU',
    PLAYING: 'PLAYING',
    PAUSED: 'PAUSED',
    LEVEL_COMPLETE: 'LEVEL_COMPLETE',
    GAME_OVER: 'GAME_OVER',
    VICTORY: 'VICTORY',
  };
})(window);
