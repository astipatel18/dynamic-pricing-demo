import { Job } from '../../models/schema';
import { CompetitorService } from '../competitor/intelligence-service';

export const JobService = {
  async addJob(type: 'MARKET_SCAN', payload: any) {
    return await Job.create({ type, payload });
  },

  // A simple "Worker" function that processes one job at a time
  // In a real app, this would be a separate process
  async processNextJob() {
    const job = await Job.findOneAndUpdate(
      { status: 'PENDING' },
      { status: 'PROCESSING' },
      { sort: { createdAt: 1 }, new: true }
    );

    if (!job) return null;

    try {
      console.log(`[Worker] Processing Job ${job._id} (${job.type})`);
      
      if (job.type === 'MARKET_SCAN') {
        await CompetitorService.scrapeAllForTour(job.payload.tourId);
      }

      job.status = 'COMPLETED';
      await job.save();
    } catch (err: any) {
      job.status = 'FAILED';
      job.error = err.message;
      job.attempts += 1;
      await job.save();
    }
    
    return job;
  }
};