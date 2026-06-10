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
