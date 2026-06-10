ALTER TABLE service_step_fields
  MODIFY field_type ENUM(
    'text',
    'email',
    'number',
    'date',
    'select',
    'radio',
    'checkbox',
    'choice_card',
    'company_search',
    'textarea',
    'file'
  ) NOT NULL;

UPDATE service_step_fields
SET field_type = 'company_search'
WHERE field_name = 'company_name'
  AND field_label NOT LIKE '%souhaitée%'
  AND field_label NOT LIKE '%Nom de la SCI%'
  AND field_label NOT LIKE '%Nom de l%association%';
