import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

// Thème FutureKawa : couleur primaire = vert café (au lieu du bleu Aura).
export const FutureKawaPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50:  '#eef4f0',
      100: '#d6e5db',
      200: '#aecbb9',
      300: '#7fad92',
      400: '#558b6e',
      500: '#356f4f',
      600: '#2a5a40',
      700: '#244a35',
      800: '#1e3a2b',
      900: '#16291f',
      950: '#0c1711',
    },
  },
});
