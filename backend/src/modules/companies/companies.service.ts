import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type PappersCompany = {
  nom_entreprise?: string;
  denomination?: string;
  siren?: string;
  adresse?: string | null;
  numero_tva_intracommunautaire?: string | null;
  capital?: number | string | null;
  forme_juridique?: string | null;
  forme_juridique_code?: string | null;
  siege?: {
    adresse_ligne_1?: string | null;
    code_postal?: string | null;
    ville?: string | null;
  };
};

type PappersSearchResponse = {
  resultats?: PappersCompany[];
  resultats_nom_entreprise?: PappersCompany[];
  resultats_siren?: PappersCompany[];
};

export type CompanySearchResult = {
  name: string;
  siren: string;
  capital: string | null;
  legalForm: string | null;
  vatNumber: string | null;
  address: string | null;
};

@Injectable()
export class CompaniesService {
  private readonly logger = new Logger(CompaniesService.name);

  constructor(private readonly config: ConfigService) {}

  async search(query: string): Promise<CompanySearchResult[]> {
    const q = query.trim();
    const token = this.config.get<string>('pappers.apiKey');

    if (q.length < 2) {
      return [];
    }

    const url = new URL('https://suggestions.pappers.fr/v2');
    url.searchParams.set('q', q);
    url.searchParams.set('cibles', 'siren,nom_entreprise');
    url.searchParams.set('par_page', '8');
    if (token) {
      url.searchParams.set('api_token', token);
    }

    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) {
        this.logger.warn(`Pappers search failed with status ${response.status}`);
        return [];
      }

      const payload = (await response.json()) as PappersSearchResponse;
      const companies = [
        ...(payload.resultats_nom_entreprise ?? []),
        ...(payload.resultats_siren ?? []),
        ...(payload.resultats ?? []),
      ];
      const seen = new Set<string>();

      return companies.reduce<CompanySearchResult[]>((results, company) => {
        const normalized = this.normalize(company);
        if (normalized && !seen.has(normalized.siren)) {
          seen.add(normalized.siren);
          results.push(normalized);
        }
        return results;
      }, []);
    } catch (error) {
      this.logger.warn(`Pappers search unavailable: ${error instanceof Error ? error.message : 'unknown error'}`);
      return [];
    }
  }

  private normalize(company: PappersCompany): CompanySearchResult | null {
    const name = company.nom_entreprise ?? company.denomination;
    const siren = company.siren;

    if (!name || !siren) {
      return null;
    }

    const addressParts = [
      company.siege?.adresse_ligne_1,
      company.siege?.code_postal,
      company.siege?.ville,
    ].filter(Boolean);

    return {
      name,
      siren,
      capital: company.capital ? String(company.capital) : null,
      legalForm: company.forme_juridique ?? company.forme_juridique_code ?? null,
      vatNumber: company.numero_tva_intracommunautaire ?? null,
      address: addressParts.length ? addressParts.join(' ') : company.adresse ?? null,
    };
  }
}
