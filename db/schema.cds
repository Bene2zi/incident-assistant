namespace bene2zi.kb;
using { cuid, managed } from '@sap/cds/common';

// Support incidents used as the knowledge base
entity Incidents : cuid, managed {
  title               : String(150) @mandatory;
  description         : LargeString;
  module              : String(20);
  status              : String(10) default 'Open';
  resolution          : LargeString;
  suggestedResolution : LargeString;
  embedding           : Vector(768);
}