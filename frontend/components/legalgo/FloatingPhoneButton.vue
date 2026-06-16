<template>
  <a
    class="floating-phone-button"
    :href="phoneHref"
    aria-label="Appeler l’administrateur LegalGo"
    title="Appeler l’administrateur LegalGo"
  >
    <v-icon icon="mdi-phone" size="24" />
    <span class="floating-phone-label">Admin</span>
  </a>
</template>

<script setup lang="ts">
const adminPhone = 'Admin';
const phoneHref = `tel:${adminPhone}`;
</script>

<style scoped>
.floating-phone-button {
  position: fixed;
  right: max(24px, env(safe-area-inset-right));
  bottom: max(24px, env(safe-area-inset-bottom));
  z-index: 120;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 56px;
  padding: 0 20px;
  border-radius: 18px;
  background: #4552c6;
  color: #ffffff;
  font-weight: 700;
  letter-spacing: 0;
  text-decoration: none;
  box-shadow: 0 14px 34px rgba(69, 82, 198, 0.28);
  transition:
    transform 0.18s ease,
    box-shadow 0.18s ease,
    background-color 0.18s ease;
}

.floating-phone-button:hover {
  transform: translateY(-2px);
  background: #3844b8;
  box-shadow: 0 18px 42px rgba(69, 82, 198, 0.34);
}

.floating-phone-button:focus-visible {
  outline: 3px solid rgba(69, 82, 198, 0.26);
  outline-offset: 4px;
}

.floating-phone-label {
  font-size: 0.92rem;
}

@media (max-width: 640px) {
  .floating-phone-button {
    right: max(16px, env(safe-area-inset-right));
    bottom: max(16px, env(safe-area-inset-bottom));
    width: 54px;
    min-width: 54px;
    min-height: 54px;
    padding: 0;
    border-radius: 17px;
  }

  .floating-phone-label {
    display: none;
  }
}
</style>
