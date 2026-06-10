const fieldLabels: Record<string, string> = {
  manager_fullname: 'Nom complet du gérant',
  registered_address: 'Adresse du siège social',
  share_capital: 'Capital social',
  company_name: 'Raison sociale',
  founder_email: 'Adresse email',
  contact_email: 'Adresse email',
  requester_email: 'Adresse email',
  email: 'Adresse email',
  deadline: 'Délai souhaité',
  legal_form: 'Forme juridique',
  activity: 'Activité principale',
  president_fullname: 'Nom complet du président',
  president_type: 'Type de président',
  company_address: 'Adresse de la société',
  siren: 'SIREN',
  decision_date: 'Date de décision',
  liquidator_fullname: 'Nom du liquidateur',
  liquidator_role: 'Qualité du liquidateur',
  closure_target: 'Préparation de la liquidation',
  current_legal_form: 'Forme juridique actuelle',
  transformation_date: 'Date de transformation',
  new_manager_fullname: 'Nom du futur gérant',
  new_president_fullname: 'Nom du futur président',
  new_company_name: 'Nouvelle dénomination sociale',
  effective_date: 'Date d’effet',
  new_registered_address: 'Nouvelle adresse du siège',
  seller_fullname: 'Cédant',
  buyer_fullname: 'Cessionnaire',
  shares_count: 'Nombre d’actions cédées',
  legal_representative: 'Représentant légal',
  formula: 'Formule',
  start_date: 'Date de début souhaitée',
  requester_firstname: 'Prénom du demandeur',
  requester_lastname: 'Nom du demandeur',
  closure_reason: 'Motif de radiation',
  association_name: 'Nom de l’association',
  association_purpose: 'Objet de l’association',
  headquarters_address: 'Adresse du siège',
  president_fullname_association: 'Président de l’association',
  treasurer_fullname: 'Trésorier',
  membership_rule: 'Règle d’adhésion',
  real_estate_activity: 'Projet immobilier',
  members_count: 'Nombre d’associés',
  tax_regime: 'Régime fiscal',
};

export const formatFieldLabel = (fieldName: string) => {
  if (fieldLabels[fieldName]) {
    return fieldLabels[fieldName];
  }

  return fieldName
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};
