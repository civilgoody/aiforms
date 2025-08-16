export interface FormField {
  selector: string;
  label?: string;
  placeholder?: string;
  type?: string;
  name?: string;
  id?: string;
  nearbyText?: string;
}

export interface MapFieldsRequest {
  profile_text: string;
  form_fields: FormField[];
}

export interface MapFieldsResponse {
  [selector: string]: string;
}
