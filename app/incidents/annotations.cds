using { IncidentService as service } from '../../srv/incident-service';

annotate service.Incidents with {
  title               @title: 'Title';
  description         @title: 'Description'          @UI.MultiLineText;
  module              @title: 'Module';
  status              @title: 'Status';
  resolution          @title: 'Resolution'           @UI.MultiLineText;
  // Written only by the action, never typed by the user
  suggestedResolution @title: 'Suggested Resolution' @UI.MultiLineText  @readonly;
};

annotate service.Incidents with @(
  UI.HeaderInfo: {
    TypeName      : 'Incident',
    TypeNamePlural: 'Incidents',
    Title         : { Value: title },
    Description   : { Value: module }
  },
  UI.SelectionFields: [ module, status ],
  UI.LineItem: [
    { Value: title },
    { Value: module },
    { Value: status, Criticality: (status = 'Resolved' ? 3 : 2) },
    { Value: modifiedAt }
  ],
  UI.Identification: [
    { $Type: 'UI.DataFieldForAction', Action: 'IncidentService.suggestResolution', Label: 'Suggest Resolution' }
  ],
  UI.FieldGroup #Incident  : { Data: [ { Value: title }, { Value: module }, { Value: status }, { Value: description } ] },
  UI.FieldGroup #Resolution: { Data: [ { Value: resolution } ] },
  UI.FieldGroup #Suggestion: { Data: [ { Value: suggestedResolution } ] },
  UI.Facets: [
    { $Type: 'UI.ReferenceFacet', ID: 'Incident',   Label: 'Incident',   Target: '@UI.FieldGroup#Incident' },
    { $Type: 'UI.ReferenceFacet', ID: 'Resolution', Label: 'Resolution', Target: '@UI.FieldGroup#Resolution' },
    { $Type: 'UI.ReferenceFacet', ID: 'Suggestion', Label: 'AI-generated, review before use', Target: '@UI.FieldGroup#Suggestion' }
  ]
);

annotate service.Incidents actions {
  // Available only for saved incidents. The new text is shown without a reload
  suggestResolution @(
    cds.odata.bindingparameter.name: '_it',
    Core.OperationAvailable: { $edmJson: { $Path: '_it/IsActiveEntity' } },
    Common.SideEffects: { TargetProperties: [ '_it/suggestedResolution' ] }
  );
};
