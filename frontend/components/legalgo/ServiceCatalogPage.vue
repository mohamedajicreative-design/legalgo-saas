<template>
  <section class="catalog-page">
    <!-- HERO -->
    <div class="catalog-hero">
      <div class="page-shell hero-grid">
        <div class="hero-content">
          <p class="eyebrow">{{ eyebrow }}</p>

          <h1 class="hero-title">
            {{ title }}
          </h1>

          <p class="hero-subtitle">
            {{ subtitle }}
          </p>
        </div>

        <div class="hero-panel">
          <div class="panel-icon">
            <v-icon :icon="icon" size="34" />
          </div>

          <strong>{{ services.length || '—' }}</strong>

          <div class="panel-description">
            <span>
              service{{ services.length > 1 ? 's' : '' }}
              disponibles
            </span>

            <small>
              Parcours juridiques en ligne
            </small>
          </div>
        </div>
      </div>
    </div>

    <!-- SERVICES -->
    <div class="page-shell services-section">
      <v-skeleton-loader
        v-if="store.loading && !services.length"
        type="card, card, card"
      />

      <v-row v-else-if="services.length">
        <v-col
          v-for="service in services"
          :key="service.id"
          cols="12"
          md="6"
        >
          <ServiceCard
            :service="service"
            :to="serviceRoute(service.slug)"
            :icon="icon"
            :category-label="title"
          />
        </v-col>
      </v-row>

      <v-alert
        v-else
        type="info"
        variant="tonal"
        icon="mdi-database-search-outline"
      >
        Aucun service actif n’est encore configuré pour cette catégorie.
      </v-alert>
    </div>
  </section>
</template>

<script setup lang="ts">
import ServiceCard from './ServiceCard.vue';

const props = defineProps<{
  categoryKey: string;
  routeBase: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  icon: string;
  routeAliases?: Record<string, string>;
}>();

const store = useServiceStore();

await store.fetchServices(props.categoryKey);

const services = computed(() => store.services);

const serviceRoute = (slug: string) =>
  `${props.routeBase}/${props.routeAliases?.[slug] ?? slug}/creer`;
</script>

<style scoped>
.catalog-page {
  min-height: 100vh;

  background:
    radial-gradient(circle at top left, #eef2ff 0%, transparent 30%),
    radial-gradient(circle at bottom right, #f1f5ff 0%, transparent 30%),
    #f7f9fc;
}

/* HERO */

.catalog-hero {
  padding: 72px 0 42px;
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 240px;
  gap: 36px;
  align-items: start;
}

.hero-content {
  max-width: 820px;
}

.eyebrow {
  margin: 0 0 12px;

  color: #4f46e5;

  font-size: 13px;
  font-weight: 800;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.hero-title {
  margin: 0;

  color: #111827;

  font-size: 58px;
  line-height: 1.05;
  letter-spacing: -2px;
  font-weight: 900;
}

.hero-subtitle {
  margin-top: 22px;

  color: #667085;

  font-size: 18px;
  line-height: 1.8;

  max-width: 760px;
}

/* PANEL */

.hero-panel {
  display: grid;
  gap: 16px;

  padding: 28px;

  background: rgba(255,255,255,.88);
  backdrop-filter: blur(10px);

  border: 1px solid #e5e7eb;
  border-radius: 28px;

  box-shadow: 0 18px 42px rgba(15,23,42,.06);
}

.panel-icon {
  width: 64px;
  height: 64px;

  display: flex;
  align-items: center;
  justify-content: center;

  border-radius: 18px;

  background: #eef2ff;
  color: #4f46e5;
}

.hero-panel strong {
  color: #4f46e5;

  font-size: 54px;
  line-height: 1;
  font-weight: 900;
}

.panel-description {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.panel-description span {
  color: #667085;
  font-size: 17px;
}

.panel-description small {
  color: #94a3b8;
  font-size: 13px;
}

/* SERVICES */

.services-section {
  padding-bottom: 90px;
}

/* RESPONSIVE */

@media (max-width: 960px) {
  .hero-grid {
    grid-template-columns: 1fr;
  }

  .hero-title {
    font-size: 44px;
  }
}

@media (max-width: 760px) {
  .catalog-hero {
    padding-top: 40px;
  }

  .hero-title {
    font-size: 38px;
    line-height: 1.12;
  }

  .hero-subtitle {
    font-size: 16px;
  }
}
</style>