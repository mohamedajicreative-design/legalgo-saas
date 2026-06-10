<template>
  <div class="secure-badges" aria-label="Moyens de paiement sécurisés">
    <span><v-icon icon="mdi-credit-card-check-outline" size="18" /> CB</span>
    <span>Visa</span>
    <span>Mastercard</span>
    <span>Google Pay</span>
  </div>
</template>

<style scoped>
.secure-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.secure-badges span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 34px;
  padding: 0 12px;
  color: #38464a;
  background: #f4f6fa;
  border: 1px solid #d7dce5;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 800;
}
</style>
