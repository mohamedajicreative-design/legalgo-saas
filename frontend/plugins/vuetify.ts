import { createVuetify } from 'vuetify';
import { aliases, mdi } from 'vuetify/iconsets/mdi';

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    icons: {
      defaultSet: 'mdi',
      aliases,
      sets: { mdi },
    },
    theme: {
      defaultTheme: 'legalgoLight',
      themes: {
        legalgoLight: {
          dark: false,
          colors: {
            primary: '#4552C6',
            secondary: '#38464A',
            accent: '#7C8A99',
            surface: '#ffffff',
            background: '#F4F6FA',
            error: '#b42318',
            success: '#177245',
          },
        },
      },
    },
    defaults: {
      VBtn: { rounded: 'sm', variant: 'flat', height: 44 },
      VCard: { rounded: 'sm', elevation: 0 },
      VTextField: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VSelect: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VTextarea: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VFileInput: { variant: 'outlined', density: 'comfortable', color: 'primary' },
      VAutocomplete: { variant: 'outlined', density: 'comfortable', color: 'primary' },
    },
  });

  nuxtApp.vueApp.use(vuetify);
});
