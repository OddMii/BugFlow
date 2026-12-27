# Database setup: transactions on a local MongoDB

This guide is optional. BugFlow runs on any MongoDB; follow it only if you use a **local** MongoDB and want transactions. For the basic installation, see the [README](../README.md#1-mongodb).

## Do you need this?

A **transaction** saves several changes together: either all of them are saved, or none.

| Your MongoDB | Transactions | What to do |
|---|---|---|
| Atlas (cloud) | Yes | Nothing |
| Local, plain install (standalone) | No | Follow the steps below if you want them |
| Local replica set | Yes | Nothing |

Without transactions, BugFlow saves the same changes one by one. A failure in the middle could leave partial data, for example an incident whose occurrence count is one too high. Details: [architecture](ARCHITECTURE.md).

## Turn a local MongoDB into a replica set

MongoDB supports transactions only in a **replica set**: a group of MongoDB servers that hold the same data. A group with one member is enough here. Your data stays.

1. In the MongoDB config file (on Windows `C:\Program Files\MongoDB\Server\<version>\bin\mongod.cfg`), replace `#replication:` with the lines below, then restart MongoDB. Both need administrator rights.

   ```yaml
   replication:
     replSetName: rs0
   ```

2. Connect once with `mongodb://127.0.0.1:27017/?directConnection=true` (in `mongosh` or the shell in Compass) and run:

   ```js
   rs.initiate({ _id: "rs0", members: [{ _id: 0, host: "127.0.0.1:27017" }] })
   ```

3. Restart the BugFlow server. The connection string stays the same.

To check it, run `rs.status()` in the same shell. The member should show `stateStr: 'PRIMARY'`.
