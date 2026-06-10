INSERT INTO service_required_documents (service_id, title, category, description, is_required, active)
VALUES
  (7, 'Pièce d’identité du président', 'Identité', 'Pièce d’identité du président ou représentant légal de l’association.', TRUE, TRUE),
  (7, 'Justificatif de domicile du siège', 'Adresse', 'Justificatif récent de l’adresse du siège de l’association.', TRUE, TRUE),
  (7, 'Liste des dirigeants', 'Gouvernance', 'Liste des membres du bureau ou dirigeants déclarés.', TRUE, TRUE),
  (7, 'Projet de statuts', 'Statuts', 'Projet ou version signée des statuts de l’association.', TRUE, TRUE)
ON DUPLICATE KEY UPDATE
  category = VALUES(category),
  description = VALUES(description),
  is_required = VALUES(is_required),
  active = VALUES(active);
