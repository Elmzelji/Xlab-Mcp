/**
 * Catalogue complet des actions ConnectXLab, partage par le serveur local
 * (stdio, paquet npm) et le serveur en ligne (src/remote, Cloudflare Worker).
 * Ajouter un tool : l'importer ici et l'ajouter a la liste.
 */

import type { Tool } from './compact.js';
import { listLabsTool } from './tools/listLabs.js';
import { listMembersTool } from './tools/listMembers.js';
import { listPostsTool } from './tools/listPosts.js';
import { listCategoriesTool } from './tools/listCategories.js';
import { createPostTool } from './tools/createPost.js';
import { sendDmTool } from './tools/sendDm.js';
import { getEarningsTool } from './tools/getEarnings.js';
import { approveMemberTool } from './tools/approveMember.js';
import { rejectMemberTool } from './tools/rejectMember.js';
import { kickMemberTool } from './tools/kickMember.js';
import { listShopsTool } from './tools/listShops.js';
import { getShopSalesTool } from './tools/getShopSales.js';
import { listClassesTool } from './tools/listClasses.js';
import { createClassTool } from './tools/createClass.js';
import { deleteClassTool } from './tools/deleteClass.js';
import { listEventsTool } from './tools/listEvents.js';
import { createEventTool } from './tools/createEvent.js';
import { deleteEventTool } from './tools/deleteEvent.js';
import { pinPostTool } from './tools/pinPost.js';
import { listCommentsTool } from './tools/listComments.js';
import { addCommentTool } from './tools/addComment.js';
import { searchMembersTool } from './tools/searchMembers.js';
import { listAdminsTool } from './tools/listAdmins.js';
import { getLabSettingsTool } from './tools/getLabSettings.js';
import { updateLabSettingsTool } from './tools/updateLabSettings.js';
import { getStatsTool } from './tools/getStats.js';
import { getVideoUsageTool } from './tools/getVideoUsage.js';
import { getEmailUsageTool } from './tools/getEmailUsage.js';
import { updatePostTool } from './tools/updatePost.js';
import { deletePostTool } from './tools/deletePost.js';
import { updateClassTool } from './tools/updateClass.js';
import { banMemberTool } from './tools/banMember.js';
import { unbanMemberTool } from './tools/unbanMember.js';
import { promoteAdminTool } from './tools/promoteAdmin.js';
import { demoteAdminTool } from './tools/demoteAdmin.js';
import { createCategoryTool } from './tools/createCategory.js';
import { updateCategoryTool } from './tools/updateCategory.js';
import { getMemberAiSettingsTool, updateMemberAiSettingsTool } from './tools/memberAiSettings.js';
import { getTranscriptionUsageTool } from './tools/getTranscriptionUsage.js';
import { updateTranscriptionSettingsTool, transcribeExistingVideosTool } from './tools/transcriptionSettings.js';
import { getAboutPageTool, updateAboutPageTool, manageAboutHighlightTool, manageAboutFaqTool, setAboutProductTool, manageAboutMediaTool, listAboutReviewsTool, replyAboutReviewTool } from './tools/aboutPage.js';
import { deleteCategoryTool } from './tools/deleteCategory.js';
import { updateEventTool } from './tools/updateEvent.js';
import { listInvitationsTool } from './tools/listInvitations.js';
import { sendInvitationTool } from './tools/sendInvitation.js';
import { revokeInvitationTool } from './tools/revokeInvitation.js';
import { listPluginsTool } from './tools/listPlugins.js';
import { togglePluginTool } from './tools/togglePlugin.js';
import { setMetaPixelTool } from './tools/setMetaPixel.js';
import { setWelcomeDmTool } from './tools/setWelcomeDm.js';
import { listLevelsTool } from './tools/listLevels.js';
import { updateLevelTool } from './tools/updateLevel.js';
import { listLabLinksTool } from './tools/listLabLinks.js';
import { createLabLinkTool } from './tools/createLabLink.js';
import { updateLabLinkTool } from './tools/updateLabLink.js';
import { deleteLabLinkTool } from './tools/deleteLabLink.js';
import { newsletterDashboardTool } from './tools/newsletterDashboard.js';
import { listNewsletterEditionsTool } from './tools/listNewsletterEditions.js';
import { createNewsletterEditionTool } from './tools/createNewsletterEdition.js';
import { sendNewsletterEditionTool } from './tools/sendNewsletterEdition.js';
import { listNewsletterSubscribersTool } from './tools/listNewsletterSubscribers.js';
import { listPodcastShowsTool } from './tools/listPodcastShows.js';
import { createPodcastShowTool } from './tools/createPodcastShow.js';
import { listPodcastEpisodesTool } from './tools/listPodcastEpisodes.js';
import { listPodcastSubscribersTool } from './tools/listPodcastSubscribers.js';
import { updateSlugTool } from './tools/updateSlug.js';
import { listChannelSubscribersTool } from './tools/listChannelSubscribers.js';
import { createShopProductTool } from './tools/createShopProduct.js';
import { updateShopProductTool } from './tools/updateShopProduct.js';
import { deleteShopProductTool } from './tools/deleteShopProduct.js';
import { createPodcastEpisodeTool } from './tools/createPodcastEpisode.js';
import { updatePodcastEpisodeTool } from './tools/updatePodcastEpisode.js';
import { publishPodcastEpisodeTool } from './tools/publishPodcastEpisode.js';
import { unpublishPodcastEpisodeTool } from './tools/unpublishPodcastEpisode.js';
import { getStripeConnectStatusTool } from './tools/getStripeConnectStatus.js';
import { getLinkInBioTool } from './tools/getLinkInBio.js';
import { updateLinkInBioTool } from './tools/updateLinkInBio.js';
import { toggleLinkInBioPublishTool } from './tools/toggleLinkInBioPublish.js';
import { createLinkInBioBlockTool } from './tools/createLinkInBioBlock.js';
import { updateLinkInBioBlockTool } from './tools/updateLinkInBioBlock.js';
import { deleteLinkInBioBlockTool } from './tools/deleteLinkInBioBlock.js';
import { reorderLinkInBioBlocksTool } from './tools/reorderLinkInBioBlocks.js';
import { listCompaniesTool } from './tools/listCompanies.js';
import { createCompanyTool } from './tools/createCompany.js';
import { updateCompanyTool } from './tools/updateCompany.js';
import { deleteCompanyTool } from './tools/deleteCompany.js';
import { listCompanyCategoriesTool } from './tools/listCompanyCategories.js';
import { createCompanyCategoryTool } from './tools/createCompanyCategory.js';
import { updateCompanyCategoryTool } from './tools/updateCompanyCategory.js';
import { deleteCompanyCategoryTool } from './tools/deleteCompanyCategory.js';
import { toggleCompanyVisibilityTool } from './tools/toggleCompanyVisibility.js';
import { listFunnelOffersTool } from './tools/listFunnelOffers.js';
import { getFunnelTool } from './tools/getFunnel.js';
import { createFunnelTool } from './tools/createFunnel.js';
import { updateFunnelTool } from './tools/updateFunnel.js';
import { deleteFunnelTool } from './tools/deleteFunnel.js';
import { setFunnelItemTool } from './tools/setFunnelItem.js';
import { deleteFunnelItemTool } from './tools/deleteFunnelItem.js';
import { getFunnelStatsTool } from './tools/getFunnelStats.js';
import { getUpsellOfferTool } from './tools/getUpsellOffer.js';
import { listCoachingProgramsTool, listCoachingWeeksTool, getCoachingWeekTool, saveCoachingWeekTool, importCoachingWeekTool, scheduleCoachingWeekTool, detectCoachingLoadsTool } from './tools/coaching.js';
import { createCoachingProgramTool, updateCoachingProgramTool, deleteCoachingProgramTool, getCoachingAudienceTool, setCoachingAudienceTool, listCoachingLabMembersTool, listCoachingAthletesTool, getCoachingAthleteTool, duplicateCoachingWeekTool, swapCoachingWeeksTool, deleteCoachingWeekTool, unscheduleCoachingWeekTool, listCoachingTestsTool, createCoachingTestTool, updateCoachingTestTool, deleteCoachingTestTool, updateCoachingComparisonTool } from './tools/coachingManage.js';
import { copyCoachingDayTool, listCoachingNotesTool, replyCoachingNoteTool, listCoachingMovementVideosTool, setCoachingMovementVideoTool } from './tools/coachingFeatures.js';
import { listNutritionFollowsTool, startNutritionFollowTool, getNutritionIntakeTool, getNutritionPlanTool, saveNutritionPlanTool, sendNutritionPlanTool, listNutritionCheckinsTool, replyNutritionCheckinTool, addNutritionMeasuresTool, getNutritionDashboardTool } from './tools/nutrition.js';
import { updateUpsellOfferTool } from './tools/updateUpsellOffer.js';
import { getUpsellStatsTool } from './tools/getUpsellStats.js';
import { getProductAffiliationConfigTool } from './tools/getProductAffiliationConfig.js';
import { updateProductAffiliationConfigTool } from './tools/updateProductAffiliationConfig.js';
import { listProductAffiliatesTool } from './tools/listProductAffiliates.js';
import { manageProductAffiliateTool } from './tools/manageProductAffiliate.js';
import { getLabAffiliationConfigTool } from './tools/getLabAffiliationConfig.js';
import { updateLabAffiliationConfigTool } from './tools/updateLabAffiliationConfig.js';
import { listLabAffiliatesTool } from './tools/listLabAffiliates.js';
import { manageLabAffiliateTool } from './tools/manageLabAffiliate.js';
import { getSubscriptionSettingsTool } from './tools/getSubscriptionSettings.js';
import { addSubscriptionPriceTool } from './tools/addSubscriptionPrice.js';
import { setCurrentSubscriptionPriceTool } from './tools/setCurrentSubscriptionPrice.js';
import { deleteSubscriptionPriceTool } from './tools/deleteSubscriptionPrice.js';
import { updateTrialSettingsTool } from './tools/updateTrialSettings.js';
import { createSubscriptionTierTool, updateSubscriptionTierTool, archiveSubscriptionTierTool } from './tools/subscriptionTiers.js';
import { listPixelRequestsTool } from './tools/listPixelRequests.js';
import { managePixelRequestTool } from './tools/managePixelRequest.js';
import { getNewsletterEditionTool } from './tools/getNewsletterEdition.js';
import { updateNewsletterEditionTool } from './tools/updateNewsletterEdition.js';
import { deleteNewsletterEditionTool } from './tools/deleteNewsletterEdition.js';
import { scheduleNewsletterEditionTool } from './tools/scheduleNewsletterEdition.js';
import { deleteNewsletterSubscriberTool } from './tools/deleteNewsletterSubscriber.js';
import { getNewsletterSettingsTool } from './tools/getNewsletterSettings.js';
import { updateNewsletterSettingsTool } from './tools/updateNewsletterSettings.js';
import { getNewsletterRevenueTool } from './tools/getNewsletterRevenue.js';
import { stopNewsletterTool } from './tools/stopNewsletter.js';
import { reactivateNewsletterTool } from './tools/reactivateNewsletter.js';
import { reorderClassTool } from './tools/reorderClass.js';
import { getClassContentTool } from './tools/getClassContent.js';
import { getChapterTool } from './tools/getChapter.js';
import { getChapterVideoTool } from './tools/getChapterVideo.js';
import { getChapterFormatGuideTool } from './tools/getChapterFormatGuide.js';
import { reorderClassContentTool } from './tools/reorderClassContent.js';
import { setClassFontTool } from './tools/setClassFont.js';
import { createClassSectionTool } from './tools/createClassSection.js';
import { updateClassSectionTool } from './tools/updateClassSection.js';
import { deleteClassSectionTool } from './tools/deleteClassSection.js';
import { duplicateClassSectionTool } from './tools/duplicateClassSection.js';
import { createChapterTool } from './tools/createChapter.js';
import { updateChapterTool } from './tools/updateChapter.js';
import { deleteChapterTool } from './tools/deleteChapter.js';
import { duplicateChapterTool } from './tools/duplicateChapter.js';
import { fetchChapterVideoTool } from './tools/fetchChapterVideo.js';
import { deleteChapterVideoTool } from './tools/deleteChapterVideo.js';
import { addChapterLinkTool } from './tools/addChapterLink.js';
import { updateChapterLinkTool } from './tools/updateChapterLink.js';
import { deleteChapterLinkTool } from './tools/deleteChapterLink.js';
import { fetchChapterFileTool } from './tools/fetchChapterFile.js';
import { renameChapterFileTool } from './tools/renameChapterFile.js';
import { deleteChapterFileTool } from './tools/deleteChapterFile.js';
import { listCalendarsTool } from './tools/listCalendars.js';
import { getCalendarTool } from './tools/getCalendar.js';
import { getCalendarPipelineTool } from './tools/getCalendarPipeline.js';
import { updateCalendarTool } from './tools/updateCalendar.js';
import { updateCalendarAvailabilityTool } from './tools/updateCalendarAvailability.js';
import { addCalendarQuestionTool } from './tools/addCalendarQuestion.js';
import { updateCalendarQuestionTool } from './tools/updateCalendarQuestion.js';
import { deleteCalendarQuestionTool } from './tools/deleteCalendarQuestion.js';
import { updateCalendarDisqualifRulesTool } from './tools/updateCalendarDisqualifRules.js';
import { updateCalendarFollowupConfigTool } from './tools/updateCalendarFollowupConfig.js';
import { getSmartJoinTool } from './tools/getSmartJoin.js';
import { updateSmartJoinSettingsTool } from './tools/updateSmartJoinSettings.js';
import { addSmartJoinQuestionTool } from './tools/addSmartJoinQuestion.js';
import { updateSmartJoinQuestionTool } from './tools/updateSmartJoinQuestion.js';
import { reorderSmartJoinQuestionsTool } from './tools/reorderSmartJoinQuestions.js';
import { deleteSmartJoinQuestionTool } from './tools/deleteSmartJoinQuestion.js';
import { duplicateSmartJoinQuestionTool } from './tools/duplicateSmartJoinQuestion.js';
import { listSmartJoinResponsesTool } from './tools/listSmartJoinResponses.js';
import { clearSmartJoinResponsesTool } from './tools/clearSmartJoinResponses.js';
import { getLinkInBioCatalogTool } from './tools/getLinkInBioCatalog.js';
import { getQuizSettingsTool } from './tools/getQuizSettings.js';
import { updateQuizSettingsTool } from './tools/updateQuizSettings.js';
import { listQuizTemplatesTool } from './tools/listQuizTemplates.js';
import { listQuizzesTool } from './tools/listQuizzes.js';
import { createQuizTool } from './tools/createQuiz.js';
import { getQuizTool } from './tools/getQuiz.js';
import { updateQuizTool } from './tools/updateQuiz.js';
import { deleteQuizTool } from './tools/deleteQuiz.js';
import { setQuizPublishedTool } from './tools/setQuizPublished.js';
import { createQuizItemTool } from './tools/createQuizItem.js';
import { updateQuizItemTool } from './tools/updateQuizItem.js';
import { deleteQuizItemTool } from './tools/deleteQuizItem.js';
import { reorderQuizItemsTool } from './tools/reorderQuizItems.js';
import { createQuizAnswerTool } from './tools/createQuizAnswer.js';
import { updateQuizAnswerTool } from './tools/updateQuizAnswer.js';
import { deleteQuizAnswerTool } from './tools/deleteQuizAnswer.js';
import { createQuizProfileTool } from './tools/createQuizProfile.js';
import { updateQuizProfileTool } from './tools/updateQuizProfile.js';
import { deleteQuizProfileTool } from './tools/deleteQuizProfile.js';
import { listQuizLeadsTool } from './tools/listQuizLeads.js';
import { getQuizLeadTool } from './tools/getQuizLead.js';
import { getQuizStatsTool } from './tools/getQuizStats.js';
import { getDmSequenceSettingsTool } from './tools/getDmSequenceSettings.js';
import { updateDmSequenceSettingsTool } from './tools/updateDmSequenceSettings.js';
import { listDmSequenceTargetPostsTool } from './tools/listDmSequenceTargetPosts.js';
import { listDmSequencesTool } from './tools/listDmSequences.js';
import { createDmSequenceTool } from './tools/createDmSequence.js';
import { getDmSequenceTool } from './tools/getDmSequence.js';
import { updateDmSequenceTool } from './tools/updateDmSequence.js';
import { setDmSequenceStatusTool } from './tools/setDmSequenceStatus.js';
import { previewDmSequenceTool } from './tools/previewDmSequence.js';
import { getDmSequenceStatsTool } from './tools/getDmSequenceStats.js';
import { listDmEnrollmentsTool } from './tools/listDmEnrollments.js';
import { manageDmEnrollmentTool } from './tools/manageDmEnrollment.js';
import { getAssistantSettingsTool } from './tools/getAssistantSettings.js';
import { updateAssistantSettingsTool } from './tools/updateAssistantSettings.js';
import { getAssistantProductsTool } from './tools/getAssistantProducts.js';
import { updateAssistantProductsTool } from './tools/updateAssistantProducts.js';
import { listAssistantActionsTool } from './tools/listAssistantActions.js';
import { getAssistantActionTool } from './tools/getAssistantAction.js';
import { listAssistantDecisionsTool } from './tools/listAssistantDecisions.js';
import { approveAssistantActionTool } from './tools/approveAssistantAction.js';
import { rejectAssistantActionTool } from './tools/rejectAssistantAction.js';
import { correctAssistantActionTool } from './tools/correctAssistantAction.js';
import { requestAssistantPostDraftTool } from './tools/requestAssistantPostDraft.js';
import { getAssistantSummaryTool } from './tools/getAssistantSummary.js';
import { listPartnerAgentsTool } from './tools/listPartnerAgents.js';
import { getPartnerAgentTool } from './tools/getPartnerAgent.js';
import { createPartnerAgentTool } from './tools/createPartnerAgent.js';
import { updatePartnerAgentTool } from './tools/updatePartnerAgent.js';
import { setPartnerAgentPublishedTool } from './tools/setPartnerAgentPublished.js';
import { deletePartnerAgentTool } from './tools/deletePartnerAgent.js';
import { checkPartnerAgentLinksTool } from './tools/checkPartnerAgentLinks.js';
import { getPartnerAgentStatsTool } from './tools/getPartnerAgentStats.js';

const tools = [
    listLabsTool,
    listMembersTool,
    listPostsTool,
    listCategoriesTool,
    createPostTool,
    sendDmTool,
    getEarningsTool,
    approveMemberTool,
    rejectMemberTool,
    kickMemberTool,
    listShopsTool,
    getShopSalesTool,
    listClassesTool,
    createClassTool,
    deleteClassTool,
    listEventsTool,
    createEventTool,
    deleteEventTool,
    pinPostTool,
    listCommentsTool,
    addCommentTool,
    searchMembersTool,
    listAdminsTool,
    getLabSettingsTool,
    updateLabSettingsTool,
    getStatsTool,
    getVideoUsageTool,
    getEmailUsageTool,
    updatePostTool,
    deletePostTool,
    updateClassTool,
    banMemberTool,
    unbanMemberTool,
    promoteAdminTool,
    demoteAdminTool,
    createCategoryTool,
    updateCategoryTool,
    getMemberAiSettingsTool,
    updateMemberAiSettingsTool,
    getTranscriptionUsageTool,
    updateTranscriptionSettingsTool,
    transcribeExistingVideosTool,
    getAboutPageTool,
    updateAboutPageTool,
    manageAboutHighlightTool,
    manageAboutFaqTool,
    setAboutProductTool,
    manageAboutMediaTool,
    listAboutReviewsTool,
    replyAboutReviewTool,
    deleteCategoryTool,
    updateEventTool,
    listInvitationsTool,
    sendInvitationTool,
    revokeInvitationTool,
    listPluginsTool,
    togglePluginTool,
    setMetaPixelTool,
    setWelcomeDmTool,
    listLevelsTool,
    updateLevelTool,
    listLabLinksTool,
    createLabLinkTool,
    updateLabLinkTool,
    deleteLabLinkTool,
    newsletterDashboardTool,
    listNewsletterEditionsTool,
    createNewsletterEditionTool,
    sendNewsletterEditionTool,
    listNewsletterSubscribersTool,
    listPodcastShowsTool,
    createPodcastShowTool,
    listPodcastEpisodesTool,
    listPodcastSubscribersTool,
    updateSlugTool,
    listChannelSubscribersTool,
    createShopProductTool,
    updateShopProductTool,
    deleteShopProductTool,
    createPodcastEpisodeTool,
    updatePodcastEpisodeTool,
    publishPodcastEpisodeTool,
    unpublishPodcastEpisodeTool,
    // Stripe Connect
    getStripeConnectStatusTool,
    // Link in Bio
    getLinkInBioTool,
    updateLinkInBioTool,
    toggleLinkInBioPublishTool,
    createLinkInBioBlockTool,
    updateLinkInBioBlockTool,
    deleteLinkInBioBlockTool,
    reorderLinkInBioBlocksTool,
    getLinkInBioCatalogTool,
    // Marketplace (societes + categories)
    listCompaniesTool,
    createCompanyTool,
    updateCompanyTool,
    deleteCompanyTool,
    listCompanyCategoriesTool,
    createCompanyCategoryTool,
    updateCompanyCategoryTool,
    deleteCompanyCategoryTool,
    toggleCompanyVisibilityTool,
    // Tunnels de vente (order bump / upsell / downsell)
    listFunnelOffersTool,
    getFunnelTool,
    createFunnelTool,
    updateFunnelTool,
    deleteFunnelTool,
    setFunnelItemTool,
    deleteFunnelItemTool,
    getFunnelStatsTool,
    // Offre (upsell) sous les videos d'une formation / les seances d'une programmation
    getUpsellOfferTool,
    updateUpsellOfferTool,
    getUpsellStatsTool,
    // Programmes de coaching (programmations, semaines, charges en %)
    listCoachingProgramsTool,
    listCoachingWeeksTool,
    getCoachingWeekTool,
    saveCoachingWeekTool,
    importCoachingWeekTool,
    scheduleCoachingWeekTool,
    detectCoachingLoadsTool,
    createCoachingProgramTool,
    updateCoachingProgramTool,
    deleteCoachingProgramTool,
    getCoachingAudienceTool,
    setCoachingAudienceTool,
    listCoachingLabMembersTool,
    listCoachingAthletesTool,
    getCoachingAthleteTool,
    duplicateCoachingWeekTool,
    swapCoachingWeeksTool,
    deleteCoachingWeekTool,
    unscheduleCoachingWeekTool,
    listCoachingTestsTool,
    createCoachingTestTool,
    updateCoachingTestTool,
    deleteCoachingTestTool,
    updateCoachingComparisonTool,
    copyCoachingDayTool,
    listCoachingNotesTool,
    replyCoachingNoteTool,
    listCoachingMovementVideosTool,
    setCoachingMovementVideoTool,
    // Suivi nutrition (plug-in coaching)
    listNutritionFollowsTool,
    startNutritionFollowTool,
    getNutritionIntakeTool,
    getNutritionPlanTool,
    saveNutritionPlanTool,
    sendNutritionPlanTool,
    listNutritionCheckinsTool,
    replyNutritionCheckinTool,
    addNutritionMeasuresTool,
    getNutritionDashboardTool,
    // Affiliation (par-produit + lab-level)
    getProductAffiliationConfigTool,
    updateProductAffiliationConfigTool,
    listProductAffiliatesTool,
    manageProductAffiliateTool,
    getLabAffiliationConfigTool,
    updateLabAffiliationConfigTool,
    listLabAffiliatesTool,
    manageLabAffiliateTool,
    // Abonnements (prix / essai / demandes pixel affilies)
    getSubscriptionSettingsTool,
    addSubscriptionPriceTool,
    setCurrentSubscriptionPriceTool,
    deleteSubscriptionPriceTool,
    updateTrialSettingsTool,
    createSubscriptionTierTool,
    updateSubscriptionTierTool,
    archiveSubscriptionTierTool,
    listPixelRequestsTool,
    managePixelRequestTool,
    // Newsletter (complements : editions CRUD, abonnes, config)
    getNewsletterEditionTool,
    updateNewsletterEditionTool,
    deleteNewsletterEditionTool,
    scheduleNewsletterEditionTool,
    deleteNewsletterSubscriberTool,
    getNewsletterSettingsTool,
    updateNewsletterSettingsTool,
    getNewsletterRevenueTool,
    stopNewsletterTool,
    reactivateNewsletterTool,
    // Reorder cours
    reorderClassTool,
    // Contenu d'une formation : ensembles, chapitres, video, ressources, police
    getClassContentTool,
    getChapterTool,
    getChapterVideoTool,
    getChapterFormatGuideTool,
    reorderClassContentTool,
    setClassFontTool,
    createClassSectionTool,
    updateClassSectionTool,
    deleteClassSectionTool,
    duplicateClassSectionTool,
    createChapterTool,
    updateChapterTool,
    deleteChapterTool,
    duplicateChapterTool,
    fetchChapterVideoTool,
    deleteChapterVideoTool,
    addChapterLinkTool,
    updateChapterLinkTool,
    deleteChapterLinkTool,
    fetchChapterFileTool,
    renameChapterFileTool,
    deleteChapterFileTool,
    // Calendrier IA (booking)
    listCalendarsTool,
    getCalendarTool,
    getCalendarPipelineTool,
    updateCalendarTool,
    updateCalendarAvailabilityTool,
    addCalendarQuestionTool,
    updateCalendarQuestionTool,
    deleteCalendarQuestionTool,
    updateCalendarDisqualifRulesTool,
    updateCalendarFollowupConfigTool,
    // Smart Join (questions de qualification + reponses prospects)
    getSmartJoinTool,
    updateSmartJoinSettingsTool,
    addSmartJoinQuestionTool,
    updateSmartJoinQuestionTool,
    reorderSmartJoinQuestionsTool,
    deleteSmartJoinQuestionTool,
    duplicateSmartJoinQuestionTool,
    listSmartJoinResponsesTool,
    clearSmartJoinResponsesTool,
    // Quiz (capture + qualification de prospects)
    getQuizSettingsTool,
    updateQuizSettingsTool,
    listQuizTemplatesTool,
    listQuizzesTool,
    createQuizTool,
    getQuizTool,
    updateQuizTool,
    deleteQuizTool,
    setQuizPublishedTool,
    createQuizItemTool,
    updateQuizItemTool,
    deleteQuizItemTool,
    reorderQuizItemsTool,
    createQuizAnswerTool,
    updateQuizAnswerTool,
    deleteQuizAnswerTool,
    createQuizProfileTool,
    updateQuizProfileTool,
    deleteQuizProfileTool,
    listQuizLeadsTool,
    getQuizLeadTool,
    getQuizStatsTool,
    // Sequences DM (DM programmes aux membres)
    getDmSequenceSettingsTool,
    updateDmSequenceSettingsTool,
    listDmSequenceTargetPostsTool,
    listDmSequencesTool,
    createDmSequenceTool,
    getDmSequenceTool,
    updateDmSequenceTool,
    setDmSequenceStatusTool,
    previewDmSequenceTool,
    getDmSequenceStatsTool,
    listDmEnrollmentsTool,
    manageDmEnrollmentTool,
    // Lou (assistant IA de l'owner)
    getAssistantSettingsTool,
    updateAssistantSettingsTool,
    getAssistantProductsTool,
    updateAssistantProductsTool,
    listAssistantActionsTool,
    getAssistantActionTool,
    listAssistantDecisionsTool,
    approveAssistantActionTool,
    rejectAssistantActionTool,
    correctAssistantActionTool,
    requestAssistantPostDraftTool,
    getAssistantSummaryTool,
    listPartnerAgentsTool,
    getPartnerAgentTool,
    createPartnerAgentTool,
    updatePartnerAgentTool,
    setPartnerAgentPublishedTool,
    deletePartnerAgentTool,
    checkPartnerAgentLinksTool,
    getPartnerAgentStatsTool,
];


export const catalog = tools as unknown as Tool[];
