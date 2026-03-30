**Smart To-Do App – Design Document**

**1\. Overview**

The Smart To-Do App is a task management system that allows users to create tasks with deadlines and receive automatic and custom reminders to improve productivity and prevent missed deadlines.

**2\. System Architecture**

**Frontend**

*   User Interface for:
    *   Adding tasks
    *   Viewing task list
    *   Setting reminders

**Backend**

*   Handles:
    *   Task storage
    *   Reminder scheduling
    *   Notification triggering

**Database**

*   Stores:
    *   Tasks
    *   Deadlines
    *   Reminder schedules

**3\. Components**

**Task Manager**

*   Create, update, delete tasks
*   Store task details

**Reminder Engine**

*   Automatically creates reminder (deadline - 1 day)
*   Handles custom reminders
*   Avoids duplicate reminders

**Notification System**

*   Sends alerts at scheduled time
*   Types:
    *   Push notification / system notification

**4\. Data Model**

**Task Table**

*   task\_id
*   title
*   description
*   deadline
*   priority

**Reminder Table**

*   reminder\_id
*   task\_id
*   reminder\_datetime
*   type (default/custom)

**5\. Workflow**

1.  User creates task
2.  System stores task
3.  System generates:
    *   Default reminder (1 day before)
    *   Custom reminders (if added)
4.  Reminder engine schedules notifications
5.  User receives alerts

**6\. UI Design (Basic)**

*   Add Task Screen
*   Task List Screen
*   Reminder Input Section

**7\. Constraints**

*   Notifications must not duplicate
*   Reminders should not trigger in the past

**8\. Future Enhancements**

*   Google Calendar sync
*   AI-based task suggestions
*   Analytics dashboard