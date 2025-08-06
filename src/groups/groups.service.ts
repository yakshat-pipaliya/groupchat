import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Group, GroupDocument } from './group.schema';

@Injectable()
export class GroupsService {
  constructor(@InjectModel(Group.name) private groupModel: Model<GroupDocument>) { }

  async create(name: string, createdBy: string) {
    return this.groupModel.create({ name, members: [createdBy], createdBy });
  }

  async joinGroup(groupId: string, userId: string) {
    return this.groupModel.findByIdAndUpdate(
      groupId,
      { $addToSet: { members: userId } },
      { new: true }
    );
  }

  async leaveGroup(groupId: string, userId: string) {
    return this.groupModel.findByIdAndUpdate(
      groupId,
      { $pull: { members: userId } },
      { new: true }
    );
  }

  async deleteGroup(groupId: string) {
    return this.groupModel.findByIdAndDelete(groupId);
  }

  async getGroupMembers(groupId: string) {
    return this.groupModel.findById(groupId).populate('members');
  }
  
  async getGroupById(groupId: string) {
    return this.groupModel.findById(groupId);
  }

}