<template>
  <section class="home-page">
    <!-- HERO -->
    <div class="legalgo-hero">
      <div class="page-shell home-hero">
        <div class="hero-content">
          <p class="eyebrow">LegalGo SaaS</p>

          <h1 class="legalgo-title">
            Vos démarches juridiques,
            <span>pilotées en ligne</span>
          </h1>

          <p class="legalgo-subtitle">
            Choisissez une catégorie, complétez un parcours dynamique et payez
            en ligne. Votre espace client est créé automatiquement après
            validation Stripe.
          </p>

          <div class="hero-actions">
            <v-btn
              color="primary"
              size="x-large"
              rounded="xl"
              elevation="0"
              to="/creation-entreprise"
              append-icon="mdi-arrow-right"
            >
              Créer mon entreprise
            </v-btn>

            <v-btn
              variant="outlined"
              color="primary"
              size="x-large"
              rounded="xl"
              to="/login"
            >
              Connexion client
            </v-btn>
          </div>
        </div>

        <div class="hero-visual">
          

          <div class="hero-proof">
            <div class="proof-icon">
              <v-icon icon="mdi-shield-check-outline" size="28" />
            </div>

            <div>
              <strong>Parcours sécurisé</strong>
              <span>
                Formulaires dynamiques, paiement Stripe et suivi client.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- CATEGORIES -->
    <div class="page-shell categories-section">
      <div class="section-heading">
        <div>
          <p>Catégories</p>
          <h2>Choisissez votre démarche</h2>
        </div>
      </div>

      <v-skeleton-loader
        v-if="store.loading && !store.categories.length"
        type="card, card, card"
      />

      <div v-else class="categories-grid">
        <NuxtLink
          v-for="category in store.categories"
          :key="category.id"
          class="category-card"
          :to="categoryRoute(category.title)"
        >
          <div class="card-image">
            <img
              :src="categoryImage(category.title)"
              :alt="category.title"
            />
          </div>

          <div class="card-content">
            <div>
              <div class="card-badge">
                {{ category.services?.length ?? 0 }} services
              </div>

              <h3>{{ category.title }}</h3>

              <p>
                Démarches juridiques digitales avec accompagnement simplifié.
              </p>
            </div>

            <div class="card-footer">
              <span class="card-price">
                Disponible en ligne
              </span>

              <v-btn
                color="primary"
                rounded="lg"
                elevation="0"
                append-icon="mdi-arrow-right"
              >
                Commencer
              </v-btn>
            </div>
          </div>
        </NuxtLink>
      </div>

      <v-alert
        v-if="store.error"
        class="mt-6"
        type="warning"
        variant="tonal"
      >
        {{ store.error }}
      </v-alert>
    </div>
  </section>
</template>

<script setup lang="ts">
const store = useServiceStore();

await store.fetchCategories();

const imageByTitle: Record<string, string> = {
  'Création d’entreprise': '/illustrations/creation.svg',
  'Dissolution / Liquidation': '/illustrations/dissolution.svg',
  'Modification de statuts': '/illustrations/modification.svg',
  Domiciliation: '/illustrations/domiciliation.svg',
  Radiation: '/illustrations/radiation.svg',
};

const routeByTitle: Record<string, string> = {
  'Création d’entreprise': '/creation-entreprise',
  'Dissolution / Liquidation': '/dissolution-liquidation',
  'Modification de statuts': '/modification-statuts',
  Domiciliation: '/domiciliation',
  Radiation: '/radiation',
};

const categoryImage = (title: string) =>
  imageByTitle[title] ?? '/illustrations/creation.svg';

const categoryRoute = (title: string) =>
  routeByTitle[title] ?? '/creation-entreprise';
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, #eef2ff 0%, transparent 30%),
    radial-gradient(circle at bottom right, #f1f5ff 0%, transparent 30%),
    #f7f9fc;
}

/* HERO */

.legalgo-hero {
  padding: 80px 0 40px;
}

.home-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 540px;
  gap: 60px;
  align-items: center;
}

.hero-content {
  max-width: 640px;
}

.eyebrow,
.section-heading p {
  margin: 0 0 12px;
  color: #4f46e5;
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 1px;
  text-transform: uppercase;
}

.legalgo-title {
  margin: 0;
  color: #111827;
  font-size: 62px;
  line-height: 1.05;
  font-weight: 900;
  letter-spacing: -2px;
}

.legalgo-title span {
  color: #4f46e5;
}

.legalgo-subtitle {
  margin-top: 22px;
  max-width: 560px;
  color: #667085;
  font-size: 18px;
  line-height: 1.8;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 36px;
}

.hero-visual {
  position: relative;
}

.hero-visual img {
  width: 100%;
  display: block;
}

.hero-proof {
  position: absolute;
  right: 0;
  bottom: 20px;

  display: flex;
  gap: 16px;
  align-items: flex-start;

  width: 280px;
  padding: 22px;

  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);

  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 24px;

  box-shadow: 0 18px 45px rgba(15, 23, 42, 0.1);
}

.proof-icon {
  display: flex;
  align-items: center;
  justify-content: center;

  min-width: 52px;
  height: 52px;

  border-radius: 16px;
  background: #eef2ff;
  color: #4f46e5;
}

.hero-proof strong {
  display: block;
  margin-bottom: 8px;
  color: #111827;
  font-size: 16px;
}

.hero-proof span {
  color: #667085;
  line-height: 1.6;
  font-size: 14px;
}

/* SECTION */

.categories-section {
  padding-bottom: 80px;
  padding-top: 80px;
}

.section-heading {
  margin-bottom: 34px;
}

.section-heading h2 {
  margin: 0;
  color: #111827;
  font-size: 42px;
  font-weight: 800;
  letter-spacing: -1px;
}

/* GRID */

.categories-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;
}

/* CARD */

.category-card {
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);

  overflow: hidden;

  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(10px);

  border: 1px solid #e5e7eb;
  border-radius: 30px;

  text-decoration: none;

  transition:
    transform 0.22s ease,
    box-shadow 0.22s ease,
    border-color 0.22s ease;
}

.category-card:hover {
  transform: translateY(-6px);
  border-color: #c7d2fe;
  box-shadow: 0 25px 50px rgba(79, 70, 229, 0.12);
}

.card-image {
  background:
    radial-gradient(circle at top left, #eef2ff 0%, transparent 55%),
    linear-gradient(180deg, #f8faff 0%, #eef2ff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 22px;
}

.card-image img {
  width: 100%;
  max-width: 190px;
  object-fit: contain;
}

.card-content {
  display: flex;
  flex-direction: column;
  justify-content: space-between;

  padding: 28px;
}

.card-badge {
  display: inline-flex;
  align-items: center;

  padding: 8px 14px;
  margin-bottom: 18px;

  background: #eef2ff;
  color: #4f46e5;

  border-radius: 999px;

  font-size: 13px;
  font-weight: 700;
}

.category-card h3 {
  margin: 0 0 14px;
  color: #111827;
  font-size: 30px;
  font-weight: 800;
  line-height: 1.15;
}

.category-card p {
  margin: 0;
  color: #667085;
  line-height: 1.7;
  font-size: 15px;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 18px;
  margin-top: 28px;
}

.card-price {
  color: #4f46e5;
  font-weight: 700;
}

/* RESPONSIVE */

@media (max-width: 1200px) {
  .home-hero {
    grid-template-columns: 1fr;
  }

  .hero-visual {
    max-width: 720px;
  }

  .categories-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .legalgo-hero {
    padding-top: 42px;
  }

  .legalgo-title {
    font-size: 42px;
    line-height: 1.12;
  }

  .legalgo-subtitle {
    font-size: 16px;
  }

  .section-heading h2 {
    font-size: 32px;
  }

  .category-card {
    grid-template-columns: 1fr;
  }

  .card-image {
    padding: 28px 28px 0;
  }

  .card-image img {
    max-width: 180px;
  }

  .card-content {
    padding-top: 10px;
  }

  .card-footer {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-proof {
    position: static;
    width: 100%;
    margin-top: 20px;
  }
}
</style>