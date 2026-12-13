import * as migration_20260604_112404_initial from './20260604_112404_initial';
import * as migration_20260604_120028_add_blog_posts from './20260604_120028_add_blog_posts';
import * as migration_20260604_123322_add_forms_and_mcp from './20260604_123322_add_forms_and_mcp';
import * as migration_20260604_154011_add_site_config_stats from './20260604_154011_add_site_config_stats';
import * as migration_20260604_154226_add_companies from './20260604_154226_add_companies';
import * as migration_20260608_205054_advisers_companies_booking from './20260608_205054_advisers_companies_booking';
import * as migration_20260610_193625_team_orderable from './20260610_193625_team_orderable';
import * as migration_20260706_221019_add_waitlist_signups from './20260706_221019_add_waitlist_signups';
import * as migration_20260706_222240_add_membership_tracks from './20260706_222240_add_membership_tracks';
import * as migration_20260709_090217_add_attribution_fields from './20260709_090217_add_attribution_fields';
import * as migration_20260709_092056_add_analytics_events from './20260709_092056_add_analytics_events';
import * as migration_20260712_090410_add_case_study_and_partner from './20260712_090410_add_case_study_and_partner';
import * as migration_20260712_130720_add_platinum_sponsor_tier from './20260712_130720_add_platinum_sponsor_tier';
import * as migration_20260712_132402_add_impact_story_fields from './20260712_132402_add_impact_story_fields';
import * as migration_20260712_140635_add_about_homepage_globals from './20260712_140635_add_about_homepage_globals';
import * as migration_20260712_141559_add_sponsor_tiers_collection from './20260712_141559_add_sponsor_tiers_collection';
import * as migration_20260712_184709_add_media_fields from './20260712_184709_add_media_fields';
import * as migration_20260712_214450_add_team_groups from './20260712_214450_add_team_groups';
import * as migration_20260719_183539_add_case_study_elements from './20260719_183539_add_case_study_elements';
import * as migration_20260719_205115_add_case_study_content_blocks from './20260719_205115_add_case_study_content_blocks';
import * as migration_20260720_103819_add_color_mode from './20260720_103819_add_color_mode';
import * as migration_20260727_093224_add_consent_records_and_visitor_id from './20260727_093224_add_consent_records_and_visitor_id';
import * as migration_20260727_140356_drop_attribution_visitor_id from './20260727_140356_drop_attribution_visitor_id';
import * as migration_20260819_132939_add_demo_block_and_gallery_layout from './20260819_132939_add_demo_block_and_gallery_layout';
import * as migration_20260819_170710_drop_demo_embed_url from './20260819_170710_drop_demo_embed_url';
import * as migration_20260827_113402_process_timeline_fields from './20260827_113402_process_timeline_fields';
import * as migration_20260828_153051_add_site_config_member_count from './20260828_153051_add_site_config_member_count';
import * as migration_20260829_104650_add_project_team from './20260829_104650_add_project_team';
import * as migration_20260913_114726_techtour_forms_and_applicant_files from './20260913_114726_techtour_forms_and_applicant_files';
import * as migration_20260913_131103_add_submission_review from './20260913_131103_add_submission_review';
import * as migration_20260913_153347_add_techtour_visibility from './20260913_153347_add_techtour_visibility';
import * as migration_20260919_120100_techtour_event_image from './20260919_120100_techtour_event_image';
import * as migration_20260921_120439_drop_unrendered_techtour_and_form_fields from './20260921_120439_drop_unrendered_techtour_and_form_fields';
import * as migration_20260926_214026_drop_unrendered_membership_fields from './20260926_214026_drop_unrendered_membership_fields';
import * as migration_20261009_155009_add_project_press from './20261009_155009_add_project_press';
import * as migration_20261011_095039_add_project_screens from './20261011_095039_add_project_screens';
import * as migration_20261014_233556_techtour_event_wordmark from './20261014_233556_techtour_event_wordmark';
import * as migration_20261015_103530_drop_techtour_event_wordmark from './20261015_103530_drop_techtour_event_wordmark';
import * as migration_20261015_105856_add_submission_record from './20261015_105856_add_submission_record';
import * as migration_20261015_105913_add_review_score from './20261015_105913_add_review_score';
import * as migration_20261015_105928_add_host_share_links from './20261015_105928_add_host_share_links';
import * as migration_20261015_135340_techtour_privacy from './20261015_135340_techtour_privacy';
import * as migration_20261015_143428_student_homepage_mode from './20261015_143428_student_homepage_mode';
import * as migration_20261015_213816_media_webp_renditions from './20261015_213816_media_webp_renditions';
import * as migration_20261028_224350_submission_source from './20261028_224350_submission_source';
import * as migration_20261030_091835_techtour_manage_tables from './20261030_091835_techtour_manage_tables';
import * as migration_20261031_200855_techtour_members from './20261031_200855_techtour_members';
import * as migration_20261031_220858_techtour_evening_changes from './20261031_220858_techtour_evening_changes';
import * as migration_20261101_112637_mailing_tables from './20261101_112637_mailing_tables';
import * as migration_20261104_144516_host_rating_waitlist from './20261104_144516_host_rating_waitlist';
import * as migration_20261105_122506_techtour_todos from './20261105_122506_techtour_todos';
import * as migration_20261106_224650_mcp_media_upload_tool from './20261106_224650_mcp_media_upload_tool';
import * as migration_20261107_114747_add_application_stages from './20261107_114747_add_application_stages';
import * as migration_20261107_165554_mcp_admin_tools from './20261107_165554_mcp_admin_tools';
import * as migration_20261110_141651_mcp_techtour_todos_tool from './20261110_141651_mcp_techtour_todos_tool';
import * as migration_20261110_184212_user_roles from './20261110_184212_user_roles';
import * as migration_20261110_190747_onboarding from './20261110_190747_onboarding';
import * as migration_20261110_194713_member_page from './20261110_194713_member_page';
import * as migration_20261115_111519_account_mails from './20261115_111519_account_mails';
import * as migration_20261120_142841_redesign_homepage_quotes from './20261120_142841_redesign_homepage_quotes';
import * as migration_20261121_211500_team_departments from './20261121_211500_team_departments';
import * as migration_20261127_130554_payload_3_90 from './20261127_130554_payload_3_90';
import * as migration_20261130_130033_events_template from './20261130_130033_events_template';
import * as migration_20261201_170000_team_project_split from './20261201_170000_team_project_split';
import * as migration_20261201_182519_site_config_events_nav from './20261201_182519_site_config_events_nav';
import * as migration_20261202_105243_events_short_title from './20261202_105243_events_short_title';
import * as migration_20261205_104419_payload_3_94 from './20261205_104419_payload_3_94';
import * as migration_20261213_141341_team_group_kind from './20261213_141341_team_group_kind';
import * as migration_20261213_141500_team_project_teams from './20261213_141500_team_project_teams';

export const migrations = [
  {
    up: migration_20260604_112404_initial.up,
    down: migration_20260604_112404_initial.down,
    name: '20260604_112404_initial',
  },
  {
    up: migration_20260604_120028_add_blog_posts.up,
    down: migration_20260604_120028_add_blog_posts.down,
    name: '20260604_120028_add_blog_posts',
  },
  {
    up: migration_20260604_123322_add_forms_and_mcp.up,
    down: migration_20260604_123322_add_forms_and_mcp.down,
    name: '20260604_123322_add_forms_and_mcp',
  },
  {
    up: migration_20260604_154011_add_site_config_stats.up,
    down: migration_20260604_154011_add_site_config_stats.down,
    name: '20260604_154011_add_site_config_stats',
  },
  {
    up: migration_20260604_154226_add_companies.up,
    down: migration_20260604_154226_add_companies.down,
    name: '20260604_154226_add_companies',
  },
  {
    up: migration_20260608_205054_advisers_companies_booking.up,
    down: migration_20260608_205054_advisers_companies_booking.down,
    name: '20260608_205054_advisers_companies_booking',
  },
  {
    up: migration_20260610_193625_team_orderable.up,
    down: migration_20260610_193625_team_orderable.down,
    name: '20260610_193625_team_orderable',
  },
  {
    up: migration_20260706_221019_add_waitlist_signups.up,
    down: migration_20260706_221019_add_waitlist_signups.down,
    name: '20260706_221019_add_waitlist_signups',
  },
  {
    up: migration_20260706_222240_add_membership_tracks.up,
    down: migration_20260706_222240_add_membership_tracks.down,
    name: '20260706_222240_add_membership_tracks',
  },
  {
    up: migration_20260709_090217_add_attribution_fields.up,
    down: migration_20260709_090217_add_attribution_fields.down,
    name: '20260709_090217_add_attribution_fields',
  },
  {
    up: migration_20260709_092056_add_analytics_events.up,
    down: migration_20260709_092056_add_analytics_events.down,
    name: '20260709_092056_add_analytics_events',
  },
  {
    up: migration_20260712_090410_add_case_study_and_partner.up,
    down: migration_20260712_090410_add_case_study_and_partner.down,
    name: '20260712_090410_add_case_study_and_partner',
  },
  {
    up: migration_20260712_130720_add_platinum_sponsor_tier.up,
    down: migration_20260712_130720_add_platinum_sponsor_tier.down,
    name: '20260712_130720_add_platinum_sponsor_tier',
  },
  {
    up: migration_20260712_132402_add_impact_story_fields.up,
    down: migration_20260712_132402_add_impact_story_fields.down,
    name: '20260712_132402_add_impact_story_fields',
  },
  {
    up: migration_20260712_140635_add_about_homepage_globals.up,
    down: migration_20260712_140635_add_about_homepage_globals.down,
    name: '20260712_140635_add_about_homepage_globals',
  },
  {
    up: migration_20260712_141559_add_sponsor_tiers_collection.up,
    down: migration_20260712_141559_add_sponsor_tiers_collection.down,
    name: '20260712_141559_add_sponsor_tiers_collection',
  },
  {
    up: migration_20260712_184709_add_media_fields.up,
    down: migration_20260712_184709_add_media_fields.down,
    name: '20260712_184709_add_media_fields',
  },
  {
    up: migration_20260712_214450_add_team_groups.up,
    down: migration_20260712_214450_add_team_groups.down,
    name: '20260712_214450_add_team_groups',
  },
  {
    up: migration_20260719_183539_add_case_study_elements.up,
    down: migration_20260719_183539_add_case_study_elements.down,
    name: '20260719_183539_add_case_study_elements',
  },
  {
    up: migration_20260719_205115_add_case_study_content_blocks.up,
    down: migration_20260719_205115_add_case_study_content_blocks.down,
    name: '20260719_205115_add_case_study_content_blocks',
  },
  {
    up: migration_20260720_103819_add_color_mode.up,
    down: migration_20260720_103819_add_color_mode.down,
    name: '20260720_103819_add_color_mode',
  },
  {
    up: migration_20260727_093224_add_consent_records_and_visitor_id.up,
    down: migration_20260727_093224_add_consent_records_and_visitor_id.down,
    name: '20260727_093224_add_consent_records_and_visitor_id',
  },
  {
    up: migration_20260727_140356_drop_attribution_visitor_id.up,
    down: migration_20260727_140356_drop_attribution_visitor_id.down,
    name: '20260727_140356_drop_attribution_visitor_id',
  },
  {
    up: migration_20260819_132939_add_demo_block_and_gallery_layout.up,
    down: migration_20260819_132939_add_demo_block_and_gallery_layout.down,
    name: '20260819_132939_add_demo_block_and_gallery_layout',
  },
  {
    up: migration_20260819_170710_drop_demo_embed_url.up,
    down: migration_20260819_170710_drop_demo_embed_url.down,
    name: '20260819_170710_drop_demo_embed_url',
  },
  {
    up: migration_20260827_113402_process_timeline_fields.up,
    down: migration_20260827_113402_process_timeline_fields.down,
    name: '20260827_113402_process_timeline_fields',
  },
  {
    up: migration_20260828_153051_add_site_config_member_count.up,
    down: migration_20260828_153051_add_site_config_member_count.down,
    name: '20260828_153051_add_site_config_member_count',
  },
  {
    up: migration_20260829_104650_add_project_team.up,
    down: migration_20260829_104650_add_project_team.down,
    name: '20260829_104650_add_project_team',
  },
  {
    up: migration_20260913_114726_techtour_forms_and_applicant_files.up,
    down: migration_20260913_114726_techtour_forms_and_applicant_files.down,
    name: '20260913_114726_techtour_forms_and_applicant_files',
  },
  {
    up: migration_20260913_131103_add_submission_review.up,
    down: migration_20260913_131103_add_submission_review.down,
    name: '20260913_131103_add_submission_review',
  },
  {
    up: migration_20260913_153347_add_techtour_visibility.up,
    down: migration_20260913_153347_add_techtour_visibility.down,
    name: '20260913_153347_add_techtour_visibility',
  },
  {
    up: migration_20260919_120100_techtour_event_image.up,
    down: migration_20260919_120100_techtour_event_image.down,
    name: '20260919_120100_techtour_event_image',
  },
  {
    up: migration_20260921_120439_drop_unrendered_techtour_and_form_fields.up,
    down: migration_20260921_120439_drop_unrendered_techtour_and_form_fields.down,
    name: '20260921_120439_drop_unrendered_techtour_and_form_fields',
  },
  {
    up: migration_20260926_214026_drop_unrendered_membership_fields.up,
    down: migration_20260926_214026_drop_unrendered_membership_fields.down,
    name: '20260926_214026_drop_unrendered_membership_fields',
  },
  {
    up: migration_20261009_155009_add_project_press.up,
    down: migration_20261009_155009_add_project_press.down,
    name: '20261009_155009_add_project_press',
  },
  {
    up: migration_20261011_095039_add_project_screens.up,
    down: migration_20261011_095039_add_project_screens.down,
    name: '20261011_095039_add_project_screens',
  },
  {
    up: migration_20261014_233556_techtour_event_wordmark.up,
    down: migration_20261014_233556_techtour_event_wordmark.down,
    name: '20261014_233556_techtour_event_wordmark',
  },
  {
    up: migration_20261015_103530_drop_techtour_event_wordmark.up,
    down: migration_20261015_103530_drop_techtour_event_wordmark.down,
    name: '20261015_103530_drop_techtour_event_wordmark',
  },
  {
    up: migration_20261015_105856_add_submission_record.up,
    down: migration_20261015_105856_add_submission_record.down,
    name: '20261015_105856_add_submission_record',
  },
  {
    up: migration_20261015_105913_add_review_score.up,
    down: migration_20261015_105913_add_review_score.down,
    name: '20261015_105913_add_review_score',
  },
  {
    up: migration_20261015_105928_add_host_share_links.up,
    down: migration_20261015_105928_add_host_share_links.down,
    name: '20261015_105928_add_host_share_links',
  },
  {
    up: migration_20261015_135340_techtour_privacy.up,
    down: migration_20261015_135340_techtour_privacy.down,
    name: '20261015_135340_techtour_privacy',
  },
  {
    up: migration_20261015_143428_student_homepage_mode.up,
    down: migration_20261015_143428_student_homepage_mode.down,
    name: '20261015_143428_student_homepage_mode',
  },
  {
    up: migration_20261015_213816_media_webp_renditions.up,
    down: migration_20261015_213816_media_webp_renditions.down,
    name: '20261015_213816_media_webp_renditions',
  },
  {
    up: migration_20261028_224350_submission_source.up,
    down: migration_20261028_224350_submission_source.down,
    name: '20261028_224350_submission_source',
  },
  {
    up: migration_20261030_091835_techtour_manage_tables.up,
    down: migration_20261030_091835_techtour_manage_tables.down,
    name: '20261030_091835_techtour_manage_tables',
  },
  {
    up: migration_20261031_200855_techtour_members.up,
    down: migration_20261031_200855_techtour_members.down,
    name: '20261031_200855_techtour_members',
  },
  {
    up: migration_20261031_220858_techtour_evening_changes.up,
    down: migration_20261031_220858_techtour_evening_changes.down,
    name: '20261031_220858_techtour_evening_changes',
  },
  {
    up: migration_20261101_112637_mailing_tables.up,
    down: migration_20261101_112637_mailing_tables.down,
    name: '20261101_112637_mailing_tables',
  },
  {
    up: migration_20261104_144516_host_rating_waitlist.up,
    down: migration_20261104_144516_host_rating_waitlist.down,
    name: '20261104_144516_host_rating_waitlist',
  },
  {
    up: migration_20261105_122506_techtour_todos.up,
    down: migration_20261105_122506_techtour_todos.down,
    name: '20261105_122506_techtour_todos',
  },
  {
    up: migration_20261106_224650_mcp_media_upload_tool.up,
    down: migration_20261106_224650_mcp_media_upload_tool.down,
    name: '20261106_224650_mcp_media_upload_tool',
  },
  {
    up: migration_20261107_114747_add_application_stages.up,
    down: migration_20261107_114747_add_application_stages.down,
    name: '20261107_114747_add_application_stages',
  },
  {
    up: migration_20261107_165554_mcp_admin_tools.up,
    down: migration_20261107_165554_mcp_admin_tools.down,
    name: '20261107_165554_mcp_admin_tools',
  },
  {
    up: migration_20261110_141651_mcp_techtour_todos_tool.up,
    down: migration_20261110_141651_mcp_techtour_todos_tool.down,
    name: '20261110_141651_mcp_techtour_todos_tool',
  },
  {
    up: migration_20261110_184212_user_roles.up,
    down: migration_20261110_184212_user_roles.down,
    name: '20261110_184212_user_roles',
  },
  {
    up: migration_20261110_190747_onboarding.up,
    down: migration_20261110_190747_onboarding.down,
    name: '20261110_190747_onboarding',
  },
  {
    up: migration_20261110_194713_member_page.up,
    down: migration_20261110_194713_member_page.down,
    name: '20261110_194713_member_page',
  },
  {
    up: migration_20261115_111519_account_mails.up,
    down: migration_20261115_111519_account_mails.down,
    name: '20261115_111519_account_mails',
  },
  {
    up: migration_20261120_142841_redesign_homepage_quotes.up,
    down: migration_20261120_142841_redesign_homepage_quotes.down,
    name: '20261120_142841_redesign_homepage_quotes',
  },
  {
    up: migration_20261121_211500_team_departments.up,
    down: migration_20261121_211500_team_departments.down,
    name: '20261121_211500_team_departments',
  },
  {
    up: migration_20261127_130554_payload_3_90.up,
    down: migration_20261127_130554_payload_3_90.down,
    name: '20261127_130554_payload_3_90',
  },
  {
    up: migration_20261130_130033_events_template.up,
    down: migration_20261130_130033_events_template.down,
    name: '20261130_130033_events_template',
  },
  {
    up: migration_20261201_170000_team_project_split.up,
    down: migration_20261201_170000_team_project_split.down,
    name: '20261201_170000_team_project_split',
  },
  {
    up: migration_20261201_182519_site_config_events_nav.up,
    down: migration_20261201_182519_site_config_events_nav.down,
    name: '20261201_182519_site_config_events_nav',
  },
  {
    up: migration_20261202_105243_events_short_title.up,
    down: migration_20261202_105243_events_short_title.down,
    name: '20261202_105243_events_short_title',
  },
  {
    up: migration_20261205_104419_payload_3_94.up,
    down: migration_20261205_104419_payload_3_94.down,
    name: '20261205_104419_payload_3_94',
  },
  {
    up: migration_20261213_141341_team_group_kind.up,
    down: migration_20261213_141341_team_group_kind.down,
    name: '20261213_141341_team_group_kind',
  },
  {
    up: migration_20261213_141500_team_project_teams.up,
    down: migration_20261213_141500_team_project_teams.down,
    name: '20261213_141500_team_project_teams',
  },
];
