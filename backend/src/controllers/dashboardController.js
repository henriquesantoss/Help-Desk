export function createDashboardController(dashboardService) {
  return {
    async summary(req, res, next) {
      try {
        const dashboard = await dashboardService.getDashboardData(req.user);
        res.json(dashboard);
      } catch (error) {
        next(error);
      }
    },
  };
}
